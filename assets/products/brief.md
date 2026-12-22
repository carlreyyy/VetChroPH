# Sample product pictures — brief

Pictures for the 10 sample products in the demo data (Products page and Inventory). The brands are made up, so the
packaging is invented too. Drawn by `scripts/product-art.js`, which writes the SVG source and a 640 × 640 PNG for each
product. Run `node scripts/product-art.js` to redraw (needs Google Chrome).

Made on 2026-12-21 by hand-authored SVG. Recraft, the usual image generator, was not connected in that session.

```
Subject:     One flat packshot per product: wet-food can, stand-up food pouch (dog or cat face), supplement jar,
             pump bottle, tablet bottle, medicine box with blister strip or pipettes.
Style:       Flat vector illustration, soft highlight and floor shadow, brand-coloured packaging, white label panels.
Palette:     Lusog Vet #2E8B57 / #226B43 on #E4F3EA · VitaBuntot #EE8A23 / #C96E12 on #FFF0DE ·
             Bantay Health #1F4E8C / #163A69 on #E3ECF7 · Kalinga Pet #D9573F / #B5432E on #FCEBE4
             (cat food variant #2A8C82 / #1F6A62 on #E1F2EF). Neutrals #C9D2DC, #3E4652, #5B6573.
Background:  Brand tint, full bleed (the app crops pictures into rounded squares).
Output:      SVG source + PNG (raster is what the app bundles, on Android and the web).
Size:        600 × 600 viewBox, PNG rendered at 640 × 640.
Variants:    1 per product (10).
```

Staff can replace any of these with a real photo from the item's form; "Remove photo" shows the placeholder instead.
