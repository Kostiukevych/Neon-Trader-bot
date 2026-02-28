import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

register('ts-node/esm', pathToFileURL('./'));

await import('./index.js');