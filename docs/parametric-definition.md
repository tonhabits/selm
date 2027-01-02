# Definisi Parametrik SELM — Data Tree, Solver, Bake & Node Curve/Surface/Loose (issue #151 increment 3)

Status: **increment 3 selesai (core definisi parametrik umum)** — 2027-01-02; **plumbing tool/API/UI kartu `#m5-kernel` (solve/bake) selesai di increment 5** — 2027-01-02. Bump **1.47.0** + release notes selesai (increment 6a); **rilis `v1.47.0-deterministic` terverifikasi 2027-01-02 (increment 6b)** — item [`QUALITY.md`](QUALITY.md) #13 ✅ (boolean/offset lite increment 4 tersedia di [`geometry-boolean.md`](geometry-boolean.md)); issue #151 ditutup. Batas tetap: bukan runtime Grasshopper/GH2, surface mesh grid terbuka, curve polyline 2D.

Arahan owner 2 Jan 2027 02:13 UTC: Grasshopper adalah referensi konsistensi utama SELM. Setelah kernel loose geometry (increment 1) dan integrasi loose geometry ke design graph (increment 2, [`geometry-kernel.md`](geometry-kernel.md)), increment 3 membangun **definisi parametrik umum milik SELM sendiri**: data tree `item`/`list`/`tree`, solver berurutan deterministik + cache, bake idempoten ke design graph, dan node `curve`/`surface`/`loose`.

## 1. Baseline & riset

- Audit reviewer HOME-6 (issue #151): `nodegraph` lama hanya 10 tipe node datar tanpa data tree (`number/slider/vector/math/wall/floor/grid/material/merge/output`); `buildParametricDesign({})` hanya layout rumah tetap 38 elemen; belum ada solver/bake definisi parametrik umum.
- Riset nyata Grasshopper/Rhino + sumber dicatat di [`INSIGHTS-cad.md`](INSIGHTS-cad.md) S7/S8 (diverifikasi reviewer audit §174): tiga struktur data **single item, list, tree**; Panel/Param Viewer; wire single/double/dashed; operasi **flatten/graft/simplify**; komponen mengeksekusi berbeda tergantung struktur data; GH2 Solver + `GH2ShowBakeData`/`GH2WipeBakeData`; `BakeContext` (`BakeObject`/`BakeTree`/`FindBakedObjects`); GH2 alpha Bake Update mengganti baked shape bila belum dimodifikasi; Rhino ShowEdges naked/non-manifold edge; BooleanUnion gagal menandai titik di naked edge/interseksi buruk.

## 2. Honesty notes (`PARAMETRIC_HONESTY_NOTES`, 3 poin)

1. Definisi parametrik SELM = data tree item/list/tree + solver berurutan + bake idempoten pure JS deterministik; **bukan** runtime GH2/Grasshopper dan tidak mengeksekusi komponen Grasshopper asli.
2. Node curve/surface/loose hanya geometri longgar (polyline/mesh/label) lewat kernel SELM; **surface = mesh grid quad terbuka** (bukan NURBS/B-rep tertutup), tanpa boolean/offset.
3. Bake menambah elemen ke design graph dengan id deterministik + `bakeKey` idempoten tanpa jam dinding; skema meta/export bytes deterministik sejak issue #152 selesai 2027-01-02 (`DESIGN_STAMP` `1970-01-01T00:00:00.000Z`).

## 3. Data tree deterministik

Modul: [`src/core/parametric-definition.js`](../src/core/parametric-definition.js), tes [`tests/parametric-definition.test.js`](../tests/parametric-definition.test.js) (5 tes). Tanpa dependensi baru; memakai `ids-lite.js` (`sha256Hex`, `stableStringify`), `geometry.js` (`makePolyline`), `geometry-kernel.js` (`validateLooseMesh`), `loose-geometry.js` (`designBounds`, `designLooseGeometry`), `design-graph.js` (`designSummary`).

Bentuk kanonik:

```json
{ "kind": "item" | "list" | "tree", "branches": [{ "path": [0, 1], "items": [...] }], "branchCount": 1, "count": 2 }
```

- **Path** = array integer non-negatif; key string `{0;1}` (`treePathKey`). Branch diurutkan lexicographic berdasarkan path; path duplikat digabung itemnya.
- **Struktur:** 1 branch 1 item = `item`; 1 branch banyak item = `list`; >1 branch = `tree`.
- **API:** `PARAMETRIC_DEFAULTS` (beku: `version "1.0"`, `hashLen 12`, `maxNodes 128`, `maxEdges 256`, `maxDepth 16`, `maxItems 10000`, `stamp 1970-01-01T00:00:00`), `treePathKey`, `isDataTree`, `treeFromBranches`, `itemTree`, `listTree`, `normalizeDataTree`, `flattenTree`, `graftTree`, `simplifyTree`, `treeStats` (`{kind, branches, items, maxDepth, paths, hash}`).
- `normalizeDataTree`: tree → normalisasi branch; array → `list`; nilai lain → `item`.
- `flattenTree`: semua item lintas branch urut path; `graftTree`: tiap item jadi branch `path + [index]`; `simplifyTree`: buang branch kosong lalu normalisasi (path tidak dinomori ulang).
- Angka terkunci: `itemTree(42)` hash `6038464d95cf`; `listTree([1,2,3])` hash `f9381c305024`; tree 3 branch `{0;0}/{0;1}/{1}` 4 item hash `9cd482e1027c`; graft list 3 item → branch `{0;0}/{0;1}/{0;2}` hash `23e5b9f148af`; simplify `{0}[]/{1}["x"]` → item `{1}` hash `0960288e7596`.

## 4. Node types & solver

`PARAMETRIC_NODE_TYPES` (13 tipe, beku):

| Tipe | Input (opsional) | Output | Perilaku |
|---|---|---|---|
| `number` | — | `out` | item angka (`params.value`) |
| `slider` | — | `out` | clamp min/max + snap step, round 6 desimal |
| `vector` | `x`,`y`,`z` (opsional) | `out` | gabung tree x/y/z dengan broadcast scalar/branch tunggal; item `[x,y,z]` |
| `math` | `a`,`b` | `out` | `add/sub/mul/div` per branch/item; scalar broadcast; div 0 → error dengan branch/item |
| `grid` | `origin` (opsional) | `out` | tree branch per baris `{r}` berisi `cols` titik `[x,y,z]`; `rows*cols ≤ maxItems` |
| `curve` | `points` (opsional) | `out` | satu polyline per branch input (≥2 titik); `params.closed`; fallback `params.points`; elemen `pd-<id>-<n>` |
| `surface` | `points` (opsional) | `out` | mesh grid quad terbuka dari branch-branch grid (atau `params.rows/cols` + `params.points`); divalidasi kernel; elemen `mesh` loose |
| `loose` | `element` (opsional) | `out` | bungkus/kloning elemen loose (mesh/polyline/label) dengan override nama/layer/material; atau mesh dari `params.vertices/faces`; validasi struktural kernel |
| `flatten` | `in` | `out` | `flattenTree` → list |
| `graft` | `in` | `out` | `graftTree` → tree |
| `simplify` | `in` | `out` | `simplifyTree` |
| `merge` | `a`,`b` (multi, opsional) | `out` | gabung branch by path (item ditambah), urut path |
| `output` | `elements` (multi, opsional) | `out` | kumpulkan elemen dari semua input; solver mengambil elemen dari node `output` |

- **Validasi (`validateDefinition`):** objek/nodes/edges, batas `maxNodes`/`maxEdges`, id unik, tipe dikenal, endpoint valid, socket output/input valid, input wajib, input tunggal vs multi, cycle, `maxDepth`.
- **Solver (`solveDefinition(definition, {cache, hashLen, ...})`):** urutan topologis deterministik berdasarkan indeks node; setiap node menghasilkan data tree; komponen curve mengeksekusi per branch (grid tree 2 baris → 2 polyline), surface memakai semua baris grid, loose membungkus surface; output mengumpulkan elemen lintas branch; tanpa output → `{ok:false,error:"No elements in definition output"}`; error runtime (mis. div 0) → `{ok:false,error,errors}` dengan konteks branch/item.
- **Cache:** `createSolverCache()` → `{definitions: Map}`; `solveDefinition(def,{cache})` mengembalikan hasil tersimpan dengan `cached:true` dan hash sama; definisi berbeda/berubah tidak cocok.
- **Hasil solve:** `{ok, version, nodes, edges, order, elements, counts:{nodes,edges,elements,byType}, bounds:{min,max,size}, loose:{elements,points,polylines,openPolylines,closedPolylines,meshes,openShells,nonManifoldEdges,invalid,hash}, nodeSummaries, hash, cached}`. Hash 12 hex dari `stableStringify({version, order, elements, counts, bounds})`.
- **Bake (`bakeDefinition(result, design, opts)`):** menambah salinan elemen hasil solve ke `design.elements` dengan id deterministik `bake_0001…` (prefix opsional), `params.bakeKey = "<solveHash>:<index>"`, override `layer`/`material` opsional; melewati elemen yang `bakeKey`-nya sudah ada (idempoten); `design.version++` hanya bila ada yang di-bake; **tidak menyentuh `meta.updatedAt`** (tanpa jam dinding). Mengembalikan `{ok, baked, skipped, ids, hash, designHash, design, loose}`; `designHash` dari `designSummary` tanpa meta clock.

## 5. `exampleDefinition()` & angka terkunci

Graph demo 6 node / 6 edge: `origin` (vector 0,0,0) → `grid` (rows 2, cols 3, spacing 2000×1500) → `curves` (curve per baris) dan `surface` (mesh grid 2×3) → `loose` (bungkus surface) → `out` (curves + loose).

| Item | Nilai terkunci |
|---|---|
| Validasi | `{ok:true, errors:[], nodes:6, edges:6}` |
| Order | `["origin","grid","curves","surface","loose","out"]` |
| Counts | `{nodes:6, edges:6, elements:3, byType:{polyline:2, mesh:1}}` |
| Elemen | `pd-curves-1` polyline `Grid Curve 1` [[0,0],[2000,0],[4000,0]]; `pd-curves-2` polyline `Grid Curve 2` [[0,1500],[2000,1500],[4000,1500]]; `pd-loose-1` mesh `Loose Surface` 6 vertex/2 quad face |
| Bounds | `{min:[0,0,0], max:[4000,1500,0], size:[4000,1500,0]}` |
| Loose summary | `{elements:3, points:0, polylines:2, openPolylines:2, closedPolylines:0, meshes:1, openShells:1, nonManifoldEdges:0, invalid:1, hash:"6a0ddcd00fdc"}` |
| Solve hash | `4e705220418f` |
| Node summaries | grid tree 2 branch/6 item hash `ef8e1c1eddca`; curves tree 2 branch hash `2108f8680759`; surface item hash `198c302c9ace`; loose item hash `15b6285db18e`; out list 3 item hash `b158572db0a1` |
| Bake pertama (design kosong `Baked`) | `baked 3, skipped 0, ids ["bake_0001","bake_0002","bake_0003"], hash 75b17b011f79, designHash 6568779fa701, loose hash 7235ab98cc9f`; `design.version 2`; `meta.updatedAt` tidak berubah |
| Bake kedua | `baked 0, skipped 3, ids [], hash e70707d14de6, designHash 6568779fa701`; elemen tetap 3, version tetap 2 |
| Cache | solve pertama `cached:false`, kedua `cached:true`, hash sama `4e705220418f` |
| Custom graph (math add 10+4 tak terhubung output; surface quad 1000×1000; closed curve 3 titik; loose quad 100×100) | elements 3 (mesh 2, polyline 1), bounds `[0,0,0]–[1000,1000,0]`, loose hash `f7f8d7911c0f`, solve hash `c2aad5db43f5`, node math hash `256b81205865`; div 0 → error `Division by zero in node m (branch {0} item 0)` |
| Determinisme lintas proses | proses Node baru menghasilkan solve hash `4e705220418f`, bake hash `75b17b011f79`, ids `bake_0001..3`, designHash `6568779fa701` identik |

## 6. Verifikasi

- `node --test tests/parametric-definition.test.js` → **5/5 pass** (2,5 dtk).
- `npm test` root → **286/286 pass, 0 fail, 0 skipped** (156,1 dtk).
- `git diff --check` bersih; tidak ada perubahan pada `src/core/nodegraph.js` (tes nodegraph lama tetap 10 tipe/14 node/29 edge/hash `a0e05b5fa702`).
- Verifikasi reviewer HOME-6 (2027-01-02 11:07 WIB / 04:07 UTC) di merge `5f20db9`: tes fokus `node --test tests/parametric-definition.test.js` **5/5 pass** (1,5 dtk); root `node --test tests/*.test.js` **286/286 pass, 0 fail, 0 skipped** (191,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`, `VERIFY_OK` (199,8 dtk). Probe independen di luar 5 tes cocok semua angka terkunci: 13 tipe node, honesty 3, defaults frozen; tree hash item `6038464d95cf`, list `f9381c305024`, tree 3 branch `9cd482e1027c`, graft `23e5b9f148af`, simplify `0960288e7596`; `exampleDefinition()` solve `ok true` hash `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc` order `origin→grid→curves→surface→loose→out`; bake1 `baked 3, skipped 0, ids bake_0001..3, hash 75b17b011f79, designHash 6568779fa701, loose 7235ab98cc9f`, bake2 `baked 0, skipped 3, hash e70707d14de6, designHash 6568779fa701`, `meta.updatedAt` tidak berubah, elements 3, version 2; cache `cached:false → true` hash sama; graph cycle error `Definition contains a cycle`; div 0 `{"ok":false,"error":"Division by zero in node m (branch {0} item 0)"}`; determinisme lintas proses identik. Minor non-blocking: path negatif `[-1]` di `treeFromBranches` dinormalisasi diam-diam ke `[0]` (deterministik, bukan error validasi); issue #152 (meta jam) tetap terbuka; sync rilis `v1.46.0-deterministic` di `5f20db9` terverifikasi body==notes 9.556 char + 52/52 digest + 60 aset (workflow `53244196114` success).

## 7. Batas jujur & rencana berikutnya

- **Bukan runtime Grasshopper/GH2:** tidak membaca/menulis file `.gh`/GH2, tidak mengeksekusi komponen Grasshopper asli; hanya model data tree + solver + bake deterministik milik SELM.
- **Surface** hanya mesh grid quad terbuka (belum NURBS/B-rep tertutup/trim); **curve** hanya polyline 2D (bukan NURBS curve); **loose** membungkus mesh/polyline/label.
- **Plumbing definisi parametrik tersedia sejak increment 5:** tool `selm.parametric.solve`/`selm.parametric.bake` (default contoh; bake idempoten ke design graph), API `GET /api/parametric-definition/example`, `POST /api/parametric-definition/solve|bake`, kartu UI `#m5-kernel` (Muat contoh/Solve/Bake ke design + 4 honesty notes), artifact lokal `geometry-kernel` kompak; lihat [`geometry-kernel.md`](geometry-kernel.md) §7. Boolean/offset lite ada di modul terpisah [`geometry-boolean.md`](geometry-boolean.md) (increment 4, PR #158 merge `4d69056`; perbaikan weld tolerance issue #159 di increment 5) tetapi belum terintegrasi ke solver/node definisi parametrik; meta clock `meta.createdAt/updatedAt` sudah deterministik (issue #152 selesai 2027-01-02).
- Rencana berikutnya: (a) integrasi boolean/offset lite ke solver/node (backlog #163); (b) bump/rilis patch untuk perbaikan issue #152 (stamp konstan, export JSON deterministik).

## 8. Catatan pemakaian (probe reviewer HOME-6, 2027-01-02 12:20 WIB / 05:20 UTC — main `76ad8dc`)

- **Cache memberi objek hasil yang sama, bukan salinan.** `solveDefinition(def, { cache })` pada hit mengembalikan `{ ...hit, cached: true }` sehingga array `elements`/`nodeSummaries` dipakai bersama antar-pemanggil. Probe: `r1.elements === r2.elements` **true**; setelah `r2.elements[0].name = "MUTATED"`, solve ketiga dari cache mengembalikan `elements[0].name = "MUTATED"` (hash tetap `4e705220418f`; solve tanpa cache tetap `Grid Curve 1`). Aman selama pemanggil tidak memutasi hasil (bake sudah `JSON.parse(JSON.stringify(...))`, dan plumbing tool saat ini memanggil solver **tanpa** cache); sebelum dipakai proses panjang, kloning atau bekukan hasil cache.
- **`opts.maxNodes`/`maxEdges`/`maxDepth` tidak berlaku di `validateDefinition`.** Ketiganya dibaca dari konstanta beku `PARAMETRIC_DEFAULTS` (`validateDefinition(definition)` dipanggil tanpa `opts`), jadi `solveDefinition(exampleDefinition(), { maxNodes: 2 })` tetap `ok:true` (sama dengan tanpa cache). Yang benar-benar mengikuti `opts`: `hashLen` (clamp 1..64) dan `maxItems` di node `grid`/`surface`.
- **Cache tanpa eviction.** 50 definisi berbeda → `cache.definitions.size` 50; aman untuk CLI sekali jalan, perlu batas/eviction bila solver dipakai proses panjang.
- Perilaku benar yang ikut dicek probe: `treeFromBranches([])` → `kind "list"` 0 branch; `simplifyTree` membuang branch kosong tanpa menomori ulang path (`{0}[]`/`{1}["x"]` → 1 branch `{1}`); `graftTree` list 2 item → `[[0,0],[0,1]]`; urutan path numerik (`[2]` sebelum `[10]`, bukan leksikografis string).
- **Bake lewat tool** menghasilkan `hash`/`designHash` berbeda dari angka §5 (`75b17b011f79`/`6568779fa701`) karena `designHash` memuat nama design (`designSummary`) — design runtime bukan bernama `Baked`; `baked 3`, `ids bake_0001..3`, `skipped 3` pada bake kedua tetap sama.
