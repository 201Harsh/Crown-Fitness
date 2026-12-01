import { defineConfig } from 'vite';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default defineConfig({
  base: '/experience/',
  publicDir: false,
  plugins: [{
    name: 'compress-experience',
    async writeBundle({ dir }, bundle) {
      const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
      await Promise.all(chunks.map((chunk) => {
        const file = join(dir, chunk.fileName);
        const brotli = brotliCompressSync(chunk.code, { params: { [constants.BROTLI_PARAM_QUALITY]: 8 } });
        return Promise.all([writeFile(`${file}.br`, brotli), writeFile(`${file}.gz`, gzipSync(chunk.code))]);
      }));
    },
  }],
  build: {
    target: 'es2022',
    outDir: 'public/experience',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/landing/motion.mjs',
      output: {
        entryFileNames: 'motion.js',
        chunkFileNames: '[name]-[hash].js',
        manualChunks(id) {
          if (id.includes('/three/build/three.core.js')) return 'three-core';
          if (id.includes('/three/build/three.module.js')) return 'three-renderer';
        },
      },
    },
  },
});
