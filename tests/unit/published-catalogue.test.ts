import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {publishedCatalogue} from '../../src/lib/publishedCatalogue';
describe('display catalogue',()=>{it('matches the checked-in published manifest',()=>{const m=JSON.parse(readFileSync('public/content/manifest.json','utf8'));expect(publishedCatalogue).toEqual({subjects:m.subjects,announcements:m.announcements});});});
