import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

const asset = 'models/cars/lexus_rx_deep_blue_mica_wheels.glb';
const source = new URL('../public/' + asset, import.meta.url);
const destination = new URL('../dist/' + asset, import.meta.url);
const temporary = new URL('../dist/' + asset + '.tmp', import.meta.url);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.read(fileURLToPath(source));
// No quantization or simplification transform: this mode encodes the existing
// buffers without lossy filters. Topology, textures, and wheel nodes stay intact.
document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({
  method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
});
const binary = await io.writeBinary(document);
const original = await readFile(source);
if (binary.byteLength >= original.byteLength || gzipSync(binary).byteLength >= gzipSync(original).byteLength) {
  throw new Error('Packed Lexus must be smaller on disk and with gzip');
}
await stat(destination); // only replace the asset in an existing Vite build
await writeFile(temporary, binary);
await rename(temporary, destination);
console.log(`Lexus GLB: ${original.byteLength} → ${binary.byteLength} bytes (source unchanged)`);
