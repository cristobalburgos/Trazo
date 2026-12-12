# Activos de interiores · referencias de origen

En Trazo se utiliza solo una selección del inventario original. Los nombres efectivos están en public/models y public/surfaces.

Furniture Kit (2.0)

Created/distributed by Kenney (www.kenney.nl)
Creation date: 20-10-2018 16:21

------------------------------

License: (Creative Commons Zero, CC0)
http://creativecommons.org/publicdomain/zero/1.0/

This content is free to use in personal, educational and commercial projects.

Support us by crediting Kenney or www.kenney.nl (this is not mandatory)

------------------------------

Donate:   http://support.kenney.nl
Request:  http://request.kenney.nl
Patreon:  http://patreon.com/kenney/

Follow on Twitter for updates:
http://twitter.com/KenneyNL


Nature Kit (2.1)

Created/distributed by Kenney (www.kenney.nl)
Creation date: 29-04-2020 01:02

------------------------------

License: (Creative Commons Zero, CC0)
http://creativecommons.org/publicdomain/zero/1.0/

This content is free to use in personal, educational and commercial projects.

Support us by crediting Kenney or www.kenney.nl (this is not mandatory)

------------------------------

Donate:   http://support.kenney.nl
Request:  http://request.kenney.nl
Patreon:  http://patreon.com/kenney/

Follow on Twitter for updates:
http://twitter.com/KenneyNL


# Texture Credits

All textures from [ambientCG](https://ambientcg.com/) — CC0 1.0 Universal (Public Domain).

## Wall Textures
- `brick.webp` — Bricks097 (1K Color)
- `exposed-brick.webp` — Bricks059 (1K Color)
- `stone.webp` — Rock051 (1K Color)
- `wood-panel.webp` — WoodSiding009 (1K Color)
- `concrete.webp` — Concrete048 (1K Color)
- `subway-tile.webp` — Tiles093 (1K Color)

## Floor Textures
- `floor-light-oak.webp` — WoodFloor040 (1K Color)
- `floor-walnut.webp` — WoodFloor043 (1K Color)
- `floor-bamboo.webp` — WoodFloor012 (1K Color)
- `floor-laminate.webp` — WoodFloor048 (1K Color)
- `floor-tile-white.webp` — Tiles074 (1K Color)
- `floor-tile-gray.webp` — Tiles101 (1K Color)
- `floor-porcelain.webp` — Tiles099 (1K Color)
- `floor-marble-white.webp` — Marble012 (1K Color)
- `floor-marble-dark.webp` — Marble006 (1K Color)
- `floor-carpet-beige.webp` — Carpet008 (1K Color)
- `floor-carpet-gray.webp` — Carpet007 (1K Color)
- `floor-concrete.webp` — Concrete034 (1K Color)
- `floor-slate.webp` — Rock030 (1K Color)
- `floor-vinyl.webp` — WoodFloor024 (1K Color)

Generated in this repository (CC0, no photographs): `pvc-caoba.webp`, `pvc-roble.webp`, `pvc-nogal.webp` — continuous wood grain for PVC ceilings and fluted panels, made with `python3 -I docs/tools/pvc-wood.py public/surfaces`. Integer-frequency waves keep them seamless on both axes.

Distributed as WebP at the original pixel dimensions, encoded with `cwebp -q 82 -m 6 -metadata none`. Source artwork and licenses are unchanged.

------------------------------

Modelos propios de Trazo

laundryTubGranite, laundrySinkCabinet, dryer, ceilingFanWood y ceilingFanIndustrial se generan con primitivas de Three.js en docs/tools/models.js (node docs/tools/models.mjs). Son parte del repositorio, con su misma licencia MIT, sin activos de terceros.

# Muebles paramétricos de Trazo

La geometría de cocinas, closets, baños, sala, comedor, dormitorio, electrónica, electrohogar y luces (src/studio/fixtures.ts, fixtureMeshes.ts, modernMeshes.ts) es diseño propio del repositorio, con licencia MIT, sin marcas ni modelos de terceros. Las texturas de public/fixtures son CC0 1.0:

- Poly Haven (copia `zuujis-cc0/polyhaven-textures-*`): ash_veneer, european_walnut_veneer_04, black_oak_veneer, grey_lati_veneer, long_white_tiles.
- ambientCG (copia `zuujis-cc0/ambientcg-materials-*`): Marble019, Marble016, Granite003A, Terrazzo009, Fabric019 (bouclé) y Fabric016 (lino). Las telas se pasaron a gris para teñirlas con `docs/tools/texturas-2026.py`.
- travertine: generado por `docs/tools/texturas-2026.py`, sin fuente externa.

# Modelos realistas (catálogo de Objetos)

75 modelos con materiales fotográficos (madera, tela, cuero, metal, cerámica). Se convirtieron desde glTF de 1K a GLB con texturas WebP (1024 px; 512 px en objetos pequeños) y geometría comprimida con Meshopt, mediante `docs/tools/modelos-convertir.mjs` y `docs/tools/modelos-ajustar.mjs`. Las miniaturas (perspectiva y planta) se renderizan con `docs/tools/thumbs-realistas.mjs`.

- Poly Haven (https://polyhaven.com): CC0 1.0, dominio público. Archivos tomados de la copia en GitHub `zuujis-cc0/polyhaven-models-*`, que lista cada archivo con su SHA-256 y su URL original en dl.polyhaven.org.
- Khronos glTF Sample Assets (https://github.com/KhronosGroup/glTF-Sample-Assets): modelos de Wayfair, LLC por Eric Chadwick. `wf_sheen_chair` es CC0; `wf_glam_velvet_sofa`, `wf_specular_silk_pouf` y `wf_chair_damask_purplegold` son CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) y requieren esta atribución. Se cambió el formato (compresión de geometría y texturas), no el diseño.

- `sofa_01.glb` — Sofá clásico tapizado — https://polyhaven.com/a/Sofa_01 · CC0
- `sofa_02.glb` — Sofá Chesterfield de cuero — https://polyhaven.com/a/sofa_02 · CC0
- `sofa_03.glb` — Sofá estampado con flecos — https://polyhaven.com/a/sofa_03 · CC0
- `wf_glam_velvet_sofa.glb` — Sofá curvo de terciopelo — https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlamVelvetSofa · CC-BY 4.0 · Eric Chadwick / Wayfair, LLC
- `armchair_01.glb` — Butaca clásica tapizada — https://polyhaven.com/a/ArmChair_01 · CC0
- `modern_arm_chair_01.glb` — Sillón moderno de cuero — https://polyhaven.com/a/modern_arm_chair_01 · CC0
- `mid_century_lounge_chair.glb` — Sillón giratorio mid-century — https://polyhaven.com/a/mid_century_lounge_chair · CC0
- `greenchair_01.glb` — Butaca clásica verde — https://polyhaven.com/a/GreenChair_01 · CC0
- `wf_sheen_chair.glb` — Butaca de terciopelo naranja — https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair · CC0 · Eric Chadwick / Wayfair, LLC
- `wf_chair_damask_purplegold.glb` — Butaca damasco morado — https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ChairDamaskPurplegold · CC-BY 4.0 · Eric Chadwick / Wayfair, LLC
- `ottoman_01.glb` — Puf de cuero — https://polyhaven.com/a/Ottoman_01 · CC0
- `wf_specular_silk_pouf.glb` — Puf redondo de seda — https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SpecularSilkPouf · CC-BY 4.0 · Eric Chadwick / Wayfair, LLC
- `modern_coffee_table_01.glb` — Mesa de centro concreto y madera — https://polyhaven.com/a/modern_coffee_table_01 · CC0
- `modern_coffee_table_02.glb` — Mesa de centro calada — https://polyhaven.com/a/modern_coffee_table_02 · CC0
- `coffee_table_round_01.glb` — Mesa de centro redonda de mármol — https://polyhaven.com/a/coffee_table_round_01 · CC0
- `industrial_coffee_table.glb` — Mesa auxiliar industrial — https://polyhaven.com/a/industrial_coffee_table · CC0
- `side_table_01.glb` — Mesa auxiliar de madera — https://polyhaven.com/a/side_table_01 · CC0
- `side_table_tall_01.glb` — Pedestal alto de madera — https://polyhaven.com/a/side_table_tall_01 · CC0
- `modern_wooden_cabinet.glb` — Mueble TV de madera listonada — https://polyhaven.com/a/modern_wooden_cabinet · CC0
- `television_02.glb` — Televisor retro — https://polyhaven.com/a/television_02 · CC0
- `dining_chair_02.glb` — Silla de comedor capitoné — https://polyhaven.com/a/dining_chair_02 · CC0
- `painted_wooden_chair_01.glb` — Silla de madera blanca — https://polyhaven.com/a/painted_wooden_chair_01 · CC0
- `chinese_armchair.glb` — Sillón oriental de madera — https://polyhaven.com/a/chinese_armchair · CC0
- `rockingchair_01.glb` — Mecedora de madera — https://polyhaven.com/a/Rockingchair_01 · CC0
- `round_wooden_table_01.glb` — Mesa redonda de pedestal — https://polyhaven.com/a/round_wooden_table_01 · CC0
- `woodentable_03.glb` — Cómoda de madera y metal — https://polyhaven.com/a/WoodenTable_03 · CC0
- `bar_chair_round_01.glb` — Taburete alto de madera — https://polyhaven.com/a/bar_chair_round_01 · CC0
- `metal_stool_02.glb` — Taburete industrial — https://polyhaven.com/a/metal_stool_02 · CC0
- `gothicbed_01.glb` — Cama de madera tallada — https://polyhaven.com/a/GothicBed_01 · CC0
- `old_bed_frame.glb` — Cama de hierro forjado — https://polyhaven.com/a/old_bed_frame · CC0
- `vintage_day_bed.glb` — Diván de día floral — https://polyhaven.com/a/vintage_day_bed · CC0
- `classicnightstand_01.glb` — Velador clásico tallado — https://polyhaven.com/a/ClassicNightstand_01 · CC0
- `painted_wooden_nightstand.glb` — Velador rústico azul — https://polyhaven.com/a/painted_wooden_nightstand · CC0
- `drawer_cabinet.glb` — Estantería con cajones — https://polyhaven.com/a/drawer_cabinet · CC0
- `vintage_wooden_drawer_01.glb` — Cómoda de cajones vintage — https://polyhaven.com/a/vintage_wooden_drawer_01 · CC0
- `wooden_display_shelves_01.glb` — Estantería de cubos — https://polyhaven.com/a/wooden_display_shelves_01 · CC0
- `steel_frame_shelves_02.glb` — Estantería alta de acero y madera — https://polyhaven.com/a/steel_frame_shelves_02 · CC0
- `steel_frame_shelves_03.glb` — Estantería ancha industrial — https://polyhaven.com/a/steel_frame_shelves_03 · CC0
- `shelf_01.glb` — Librero blanco — https://polyhaven.com/a/Shelf_01 · CC0
- `vintage_cabinet_01.glb` — Aparador vitrina — https://polyhaven.com/a/vintage_cabinet_01 · CC0
- `painted_wooden_cabinet.glb` — Aparador blanco desgastado — https://polyhaven.com/a/painted_wooden_cabinet · CC0
- `chinese_cabinet.glb` — Armario oriental — https://polyhaven.com/a/chinese_cabinet · CC0
- `chinese_screen_panels.glb` — Biombo oriental pintado — https://polyhaven.com/a/chinese_screen_panels · CC0
- `metal_office_desk.glb` — Escritorio metálico — https://polyhaven.com/a/metal_office_desk · CC0
- `desk_lamp_arm_01.glb` — Lámpara de escritorio articulada — https://polyhaven.com/a/desk_lamp_arm_01 · CC0
- `industrial_pipe_lamp.glb` — Lámpara de mesa de tubería — https://polyhaven.com/a/industrial_pipe_lamp · CC0
- `modern_ceiling_lamp_01.glb` — Colgante de globo opal — https://polyhaven.com/a/modern_ceiling_lamp_01 · CC0
- `chandelier_01.glb` — Araña clásica de seis brazos — https://polyhaven.com/a/Chandelier_01 · CC0
- `hanging_industrial_lamp.glb` — Colgante industrial — https://polyhaven.com/a/hanging_industrial_lamp · CC0
- `ceiling_fan.glb` — Ventilador de techo — https://polyhaven.com/a/ceiling_fan · CC0
- `industrial_wall_lamp.glb` — Aplique tortuga — https://polyhaven.com/a/industrial_wall_lamp · CC0
- `ceramic_vase_01.glb` — Jarrón de cerámica alto — https://polyhaven.com/a/ceramic_vase_01 · CC0
- `ceramic_vase_02.glb` — Jarrón de cerámica ancho — https://polyhaven.com/a/ceramic_vase_02 · CC0
- `ceramic_vase_04.glb` — Jarra de cerámica — https://polyhaven.com/a/ceramic_vase_04 · CC0
- `antique_ceramic_vase_01.glb` — Jarrón de porcelana azul — https://polyhaven.com/a/antique_ceramic_vase_01 · CC0
- `hanging_picture_frame_01.glb` — Cuadro con lámina — https://polyhaven.com/a/hanging_picture_frame_01 · CC0
- `hanging_picture_frame_02.glb` — Cuadro de paisaje — https://polyhaven.com/a/hanging_picture_frame_02 · CC0
- `fancy_picture_frame_01.glb` — Óleo con marco dorado — https://polyhaven.com/a/fancy_picture_frame_01 · CC0
- `standing_picture_frame_01.glb` — Portarretrato negro — https://polyhaven.com/a/standing_picture_frame_01 · CC0
- `standing_picture_frame_02.glb` — Portarretrato blanco — https://polyhaven.com/a/standing_picture_frame_02 · CC0
- `ornate_mirror_01.glb` — Espejo de arco dorado — https://polyhaven.com/a/ornate_mirror_01 · CC0
- `wall_clock.glb` — Reloj de pared — https://polyhaven.com/a/wall_clock · CC0
- `throw_pillows_01.glb` — Cojines zigzag — https://polyhaven.com/a/throw_pillows_01 · CC0
- `wicker_basket_01.glb` — Canasto de mimbre — https://polyhaven.com/a/wicker_basket_01 · CC0
- `planter_pot_clay.glb` — Maceta de barro — https://polyhaven.com/a/planter_pot_clay · CC0
- `potted_plant_01.glb` — Ficus en maceta de barro — https://polyhaven.com/a/potted_plant_01 · CC0
- `potted_plant_02.glb` — Planta de hoja grande — https://polyhaven.com/a/potted_plant_02 · CC0
- `potted_plant_04.glb` — Suculenta en maceta blanca — https://polyhaven.com/a/potted_plant_04 · CC0
- `electric_stove.glb` — Cocina eléctrica blanca — https://polyhaven.com/a/electric_stove · CC0
- `tea_set_01.glb` — Juego de té de porcelana — https://polyhaven.com/a/tea_set_01 · CC0
- `wine_bottles_01.glb` — Botellas de vino — https://polyhaven.com/a/wine_bottles_01 · CC0
- `wooden_cutting_board.glb` — Tabla de picar — https://polyhaven.com/a/wooden_cutting_board · CC0
- `wooden_bowl_02.glb` — Cuenco de madera — https://polyhaven.com/a/wooden_bowl_02 · CC0
- `jug_01.glb` — Jarra floral de porcelana — https://polyhaven.com/a/jug_01 · CC0
- `outdoor_table_chair_set_01.glb` — Juego de mesa y silla plegable — https://polyhaven.com/a/outdoor_table_chair_set_01 · CC0

## Bibliotecas

- pdfjs-dist (Mozilla, https://github.com/mozilla/pdf.js), Apache License 2.0: lee la primera página de los PDF que se importan como plano de referencia. Se empaqueta en local con el sitio.
