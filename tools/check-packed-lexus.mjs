import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const asset = 'models/cars/lexus_rx_deep_blue_mica_wheels.glb';
const paths = ['public', 'dist'].map(dir => new URL('../' + dir + '/' + asset, import.meta.url));
const [source, packed] = await Promise.all(paths.map(file => readFile(file)));
assert(packed.length < source.length);
assert(gzipSync(packed).length < gzipSync(source).length);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [a, b] = await Promise.all(paths.map(async path => (await io.read(fileURLToPath(path))).getRoot()));
const bytes = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength);

for (const getter of ['listNodes', 'listMeshes', 'listMaterials', 'listTextures']) {
  assert.deepEqual(a[getter]().map(x => x.getName()), b[getter]().map(x => x.getName()));
}
for (const [m, mesh] of a.listMeshes().entries()) {
  const other = b.listMeshes()[m];
  assert.equal(mesh.listPrimitives().length, other.listPrimitives().length);
  for (const [p, src] of mesh.listPrimitives().entries()) {
    const dst = other.listPrimitives()[p];
    assert.deepEqual(src.listSemantics(), dst.listSemantics());
    assert.equal(src.getMode(), dst.getMode());
    for (const key of src.listSemantics()) {
      assert(bytes(src.getAttribute(key).getArray()).equals(bytes(dst.getAttribute(key).getArray())), key);
    }
    const idxA = src.getIndices()?.getArray(), idxB = dst.getIndices()?.getArray();
    assert.equal(idxA?.length, idxB?.length);
    if (!idxA || bytes(idxA).equals(bytes(idxB))) continue;
    assert.equal(src.getMode(), 4, 'only TRIANGLES may use a rotated index order');
    for (let i = 0; i < idxA.length; i += 3) {
      // The triangle codec can rotate index order within a face, not flip it.
      const match = [0, 1, 2].some(k =>
        idxA[i] === idxB[i + k] &&
        idxA[i + 1] === idxB[i + (k + 1) % 3] &&
        idxA[i + 2] === idxB[i + (k + 2) % 3]);
      assert(match, `triangle ${m}/${p}/${i / 3} changed`);
    }
  }
}
for (const [index, texture] of a.listTextures().entries()) {
  assert(bytes(texture.getImage()).equals(bytes(b.listTextures()[index].getImage())));
}
console.log('PASS: runtime decoder preserves Lexus vertex data, triangle winding, textures, and node names.');
