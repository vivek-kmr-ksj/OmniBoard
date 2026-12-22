#!/usr/bin/env python3
"""Record offline dependencies using only read-only inspections of release inputs."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / 'docs' / 'dependency-inventory.json'
MODEL_VIEWER_SHA256 = '8367184a607fbe07a78b650c0d359e5ebbd96f7e2b22f95f761f559b63430386'


def artifact(file, component, source=None, version=None, **extra):
    with file.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    return {
        'path': file.relative_to(ROOT).as_posix(),
        'component': component,
        'version': version,
        'source': source,
        'sha256': digest,
        **extra,
    }


def header_value(file, pattern):
    with file.open(encoding='utf-8') as stream:
        match = re.search(pattern, stream.read(65536))
    return match.group(1) if match else None


def java_version(jar):
    with zipfile.ZipFile(jar) as archive:
        manifest = archive.read('simulation.properties').decode('latin1') if 'simulation.properties' in archive.namelist() else ''
        match = re.search(r'^project=([a-z0-9-]+)$', manifest, re.M)
        project = match.group(1) if match else jar.stem
        properties = f'{project}/{project}.properties'
        if properties not in archive.namelist():
            return None, project
        values = dict(re.findall(r'^version\.(major|minor|dev|revision)=([0-9]+)', archive.read(properties).decode('latin1'), re.M))
        version = '.'.join(values[k] for k in ('major', 'minor', 'dev')) if {'major', 'minor', 'dev'} <= values.keys() else None
        if version and 'revision' in values:
            version += '+' + values['revision']
        return version, project


def collect():
    artifacts = []
    vendor = ROOT / 'public/vendor'
    sources = {
        'fontawesome': ('Font Awesome Free', 'https://fontawesome.com/license/free'),
        'models': ('Google model-viewer', 'https://github.com/google/model-viewer'),
        'pdf': ('PDF.js', 'https://github.com/mozilla/pdf.js'),
        'smiles-drawer': ('SmilesDrawer', 'https://github.com/reymond-group/smilesDrawer'),
    }
    for file in sorted(p for p in vendor.rglob('*') if p.is_file() and not p.name.startswith('.')):
        component, source = sources[file.relative_to(vendor).parts[0]]
        version = None
        bundled = []
        if file.suffix == '.js':
            if component == 'PDF.js':
                version = header_value(file, r'pdfjsVersion\s*=\s*([\d.]+)')
            elif file.name == 'viewer.js':
                # Matched byte-for-byte against the official 4.1.0 npm tarball.
                version = '4.1.0' if hashlib.sha256(file.read_bytes()).hexdigest() == MODEL_VIEWER_SHA256 else None
                if version:
                    bundled = [{'component': name, 'version': value} for name, value in
                               [('Three.js', 'r174'), ('@lit/reactive-element', '2.0.4'), ('lit-html', '3.2.1'), ('lit-element', '4.1.1')]]
            elif component == 'SmilesDrawer':
                match = re.search(r'\.Version="([\d.]+)"', file.read_text())
                version = match.group(1) if match else None
                bundled = [{'component': 'chroma-js', 'version': header_value(file, r'V\.version="([\d.]+)"')}]
        artifacts.append(artifact(file, component, source, version, bundled=bundled))

    simulations = ROOT / 'public/simulations'
    catalog = {row['id']: row for row in json.loads((simulations/'library.json').read_text())}
    restricted = {'studio-math', 'calc-ti-84', 'calc-ti-30xs', 'calc-scientific', 'calc-graphing', 'calc-differential', 'calc-grade', 'calc-gpa'}
    for file in sorted(simulations.glob('*.html')):
        version = header_value(file, r"""phet\.chipper\.version\s*=\s*['"]([\d.\w-]+)""")
        if version:
            source = f'https://phet.colorado.edu/en/simulations/{file.stem}'
            component = 'PhET HTML simulation'
        else:
            source = None
            component = 'Bundled browser tool'
        bundled = []
        license_id = catalog.get(file.stem, {}).get('license')
        if file.stem == 'studio-math3d-offline':
            source = 'https://github.com/ChristopherChudzicki/math3d-react/tree/ead46e6c0ab823ba3884016c0abd588d691d3dd5'
            component, version, license_id = 'Math3D React (offline build)', '1.3.0', 'MPL-2.0'
        if file.stem == 'studio-geo':
            bundled = [{'component': 'jsPDF', 'version': header_value(file, r'Version ([\d.]+) Built on')}]
        artifacts.append(artifact(file, component, source, version, bundled=bundled,
                                  license=license_id,
                                  blocked_route=file.stem in restricted))
    labs = ROOT / 'Legacy Labs'
    for jar in sorted(labs.glob('*.jar')):
        version, project = java_version(jar)
        artifacts.append(artifact(jar, 'PhET Java simulation', f'https://phet.colorado.edu/en/simulations/{project}', version,
                                  license=catalog.get(jar.stem, {}).get('license')))
    runtime = labs / 'runtime/Contents/Home'
    release = runtime/'release'
    version = header_value(release, r'JAVA_VERSION="([^"]+)"')
    detail = header_value(release, r'IMPLEMENTOR_VERSION="([^"]+)"')
    for file in sorted(p for p in runtime.rglob('*')
                       if p.is_file() and not p.is_symlink() and
                       (p.suffix in ('.jar', '.dylib') or p.parent == runtime/'bin' or p in (release, runtime/'LICENSE', runtime/'THIRD_PARTY_README'))):
        artifacts.append(artifact(file, 'Azul Zulu OpenJDK 8', 'https://www.azul.com/downloads/', version,
                                  distribution=detail))
    lock = json.loads((ROOT/'package-lock.json').read_text())
    packages = [dict(package=path.split('node_modules/')[-1], **{k: entry[k] for k in
                ('version', 'integrity', 'resolved', 'license', 'os', 'cpu', 'libc', 'optional') if k in entry})
                for path, entry in sorted(lock['packages'].items()) if path]
    return {'schema': 1, 'packages': packages, 'artifacts': artifacts}


if __name__ == '__main__':
    contents = json.dumps(collect(), indent=2, ensure_ascii=False) + '\n'
    if sys.argv[1:] == ['--check']:
        if not OUTPUT.is_file() or OUTPUT.read_text() != contents:
            sys.exit('Dependency inventory is out of date. Regenerate it before release.')
        print('Dependency inventory matches the release inputs.')
    elif not sys.argv[1:]:
        OUTPUT.write_text(contents)
        print(f'Wrote {OUTPUT.relative_to(ROOT)}.')
    else:
        sys.exit('Usage: python3 tools/inventory-dependencies.py [--check]')
