"""Build bundled Japanese lessons using the installed macOS Kyoko voice.

python3 制作工具/mame-audio-build.py kana
python3 制作工具/mame-audio-build.py words
Add new readings to the words list before running. Existing audio is retained
unless --force is passed. Each output is decoded and checked before publishing.
"""
import argparse
import array
import concurrent.futures
import json
import math
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import wave


ROOT = Path(__file__).resolve().parents[1]
RATE = 22050
SAMPLE_BYTES = 2
MANIFEST = Path(__file__).with_name('mame-audio-list.json')


def silence(seconds):
    return bytes(round(seconds * RATE) * SAMPLE_BYTES)


def read_pcm(path):
    # Core Audio writes either PCM or WAVE_FORMAT_EXTENSIBLE for mono PCM.
    with path.open('rb') as stream:
        header = stream.read(12)
        if header[:4] != b'RIFF' or header[8:] != b'WAVE':
            raise ValueError(f'Invalid WAV header: {path}')
        format_ok = False
        while chunk := stream.read(8):
            tag, size = struct.unpack('<4sI', chunk)
            data = stream.read(size)
            if size % 2:
                stream.read(1)
            if tag == b'fmt ':
                encoding, channels, rate, _, _, bits = struct.unpack('<HHIIHH', data[:16])
                if encoding == 65534:
                    encoding = int.from_bytes(data[24:26], 'little')
                format_ok = (encoding, channels, rate, bits) == (1, 1, RATE, 16)
            if tag == b'data' and format_ok:
                return data
    raise ValueError(f'Unexpected PCM format: {path}')


def energy(pcm):
    values = array.array('h', pcm)
    if not values:
        return 0
    return math.sqrt(sum(v*v for v in values) / len(values))


def speak(text, speed, path):
    subprocess.run(['say', '-v', 'Kyoko', '-r', str(speed), '-o', str(path),
                    '--file-format=WAVE', '--data-format=LEI16@22050', text], check=True)
    pcm = read_pcm(path)
    if energy(pcm) < 80 or len(pcm) < RATE * SAMPLE_BYTES * 0.1:
        raise ValueError(f'Missing speech signal for {text} at rate {speed}')
    return pcm


def spoken_kana(text):
    # Katakana keeps isolated は and へ distinct from their particle readings.
    if text == 'を':
        return 'オ'
    return ''.join(chr(ord(ch) + 96) for ch in text)


def generate(text, dest, kana, force, spoken):
    output = dest / (text + '.m4a')
    if output.is_file() and not force:
        return None
    with tempfile.TemporaryDirectory(dir=dest) as folder:
        tmp = Path(folder)
        term = spoken_kana(text) if kana else spoken
        first = speak(term, 143 if kana else 150, tmp / 'natural.wav')
        prefix = silence(0.22)
        pcm = prefix + first
        if kana:
            gap = silence(0.55)
            second = speak(term, 99, tmp / 'slow.wav')
            pcm += gap + second
        pcm += silence(0.42)
        with wave.open(str(tmp / 'assembled.wav'), 'wb') as wav:
            wav.setparams((1, SAMPLE_BYTES, RATE, 0, 'NONE', 'not compressed'))
            wav.writeframes(pcm)
        encoded = tmp / 'clip.m4a'
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', str(tmp/'assembled.wav'), str(encoded)], check=True)
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', str(encoded), str(tmp/'check.wav')], check=True)
        decoded = read_pcm(tmp/'check.wav')
        start = len(prefix)
        checks = [decoded[start:start+len(first)]]
        if kana:
            second_start = start + len(first) + len(gap)
            checks.append(decoded[second_start:second_start+len(second)])
        if min(map(energy, checks)) < 70:
            raise ValueError(f'Quiet decoded speech: {text}')
        if abs(len(decoded)-len(pcm)) > RATE*SAMPLE_BYTES*0.07 or energy(decoded[-len(silence(0.25)):]) > 8:
            raise ValueError(f'Incomplete clip or insufficient trailing silence: {text}')
        os.replace(encoded, output)
        return len(decoded)/(SAMPLE_BYTES*RATE)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('group', choices=('kana', 'words', 'all'), default='all', nargs='?')
    parser.add_argument('--force', action='store_true')
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    for group in ('kana', 'words') if args.group == 'all' else (args.group,):
        kana = group == 'kana'
        dest = ROOT / 'dist' / ('kana-audio' if kana else 'audio')
        dest.mkdir(parents=True, exist_ok=True)
        terms = list(dict.fromkeys(manifest[group]))
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            results = [d for d in executor.map(lambda t: generate(t, dest, kana, args.force, manifest.get('spellings', {}).get(t, t)), terms) if d is not None]
        print(f'{group}: {len(results)} generated and verified, {len(terms)-len(results)} retained.', flush=True)
        if results:
            print(f'Duration range: {min(results):.2f}–{max(results):.2f} seconds.', flush=True)


if __name__ == '__main__':
    main()
