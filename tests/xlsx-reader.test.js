import assert from 'node:assert/strict';
import {readXlsx} from '../core/xlsx-reader.js';
await assert.rejects(()=>readXlsx(new ArrayBuffer(0)),/ZIP/);
await assert.rejects(()=>readXlsx(new ArrayBuffer(100)),/ZIP/);
console.log('OK: malformed XLSX rejection; browser XML and valid workbook tests pending');
