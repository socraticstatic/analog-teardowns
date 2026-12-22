# Reunion Tower, part by part

Modelled in Claude 3D Builds. `tower/` is the building, where 1 mm in a file is 1 cm of tower. `lamp/` is one light and the joint it stands on, at full size in mm, with the lights of 1978 and 2011 as well. `pack.py` turns their STL exports into `tower.bin` and `lamp.bin`, which the page loads. The page repeats parts from there: 837 treads, 64 piers, 259 joints.

The four assemblies (`tower/main`, `lamp/main`, `lamp/lamp_1978`, `lamp/lamp_2011`) were checked for overlaps with the kernel's exact check, and none were found. The housing, gasket, glass, clamp and screws in `lamp/` are the first drawing of the light and are no longer on the page: `../fixture.js` draws them from two photographs of a real one. Nothing here has been checked for strength, and none of it is a drawing to build from.

**Published:** 561 ft tall; the ball 118 ft across with 259 lights; GeO-Deck at 470 ft and restaurant at 502 ft 11 in; four poured concrete shafts, one round with the stair and three for the lifts with glass outer walls; 837 steps; three lifts for 20 people, 60 seconds; a pad 90 ft across and 10 ft deep on 64 piers 60 ft long; 68 days of pouring in a form four feet tall; cast stainless fixtures of about 16 in with 3/4 in glass; 130 W bulbs, then one light in red, green and blue, then a light with its own white and 32 smaller ones.

**Read off a photograph** (https://commons.wikimedia.org/wiki/File:Reunion-Tower-0262.jpg), to about a metre: the lift shafts, round on the inner side and flat on the outer; the concrete walls that join them to the stair; the openings and railed bridges; the pale and dark bands, and every shade of concrete and strut. `../shafts.js` draws them. The square shaft and the ties in `tower/` are the first drawing and are no longer on the page. Below about 45 m the photograph stops, and the walls are carried down plain.

**Worked out:** everything else. The widths and walls of the shafts, the middle floor and its height, the beams, the roof's curve, the lift car, its ropes and machine, how the piers are laid out, the struts' sections, the joint, and all that sits behind the glass. The frame (`../lattice.js`) is an icosahedron with each face cut in nine and a joint added in every small triangle, open at the foot. It has the published 259 joints; the tower's own drawings were not available to check it against.

- https://en.wikipedia.org/wiki/Reunion_Tower
- https://commons.wikimedia.org/wiki/File:Reunion_Tower_Light_Fixture_Side_View.jpg
- `../../sources.html#tower`, claim by claim
- https://www.woodbinedevelopment.com/
- https://www.sundt.com/
- https://www.wiedamark.com/reunion-tower-wdm-lighting/
- https://www.audacy.com/krld/news/local/ask-the-expert-whats-new-with-the-lights-on-reunion-tower
