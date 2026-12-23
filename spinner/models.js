// Reads models/*.bin (written by models/pack.py) with this folder's three.js.
import { BufferAttribute, BufferGeometry } from 'three';
import { unpack } from './unpack.js';

export const load = (url, unit, turn) => unpack({ BufferAttribute, BufferGeometry }, url, unit, turn);
