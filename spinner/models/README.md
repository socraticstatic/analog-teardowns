# The police spinners, part by part

Modelled in Claude 3D Builds, in mm, x forward, y left, z up. `parts/` holds what is inside the cars: 47 parts and the seven assemblies that place them. `pack.py` turns their STL exports into `parts.bin`, which the page loads. `../motion.js` moves them.

The assemblies (`engine`, `car_1982`, `car_1982_up`, `car_k`, `car_2099`, `lift`, `strut`) were checked for overlaps with the kernel's exact check, and none were found. `p_belt` sits against the meshes in `../bodies/`, so it was fitted by eye. Nothing here has been checked for strength, and none of it is a drawing to build from.

**On record:** the 2019 car was built on a Volkswagen chassis; the engine's 85.5 mm bore, 69 mm stroke and 137 mm rods, and that it is a flat four cooled by a fan; K's cars were fiberglass over welded frames, and the third wheel folds under the tail.

**Worked out:** everything else. The links, arms and fork that fold the wheels, the gas struts and hinges, the floor pan, both frames, the lift fans, the power cells and the dock. The 2019 car's belts.

## The 2049 cabin

`cabin49/` holds 56 parts and `cabin_49`, the assembly that places them. `pack.py` turns them into `cabin49.bin`, and `../cabin49.js` puts them together, with their materials, for both `../live.html` and `../fly.html`.

**Seen** in four film frames on [Territory Studio's page](https://territorystudio.com/project/blade-runner-2049): the instrument hood, its two screens and two small signs, the officer's plate, the screen on its arm, the control by the door, the ribbed control by the seats, the display box, the air vents and the window rail. **Seen** in one of those frames and in [a photograph of the car in the Petersen museum](https://commons.wikimedia.org/wiki/File:Blade_Runner_-_47102814774.jpg): the seats and headrests. **Worked out:** every size, and the console, the overhead panel, the floor, the pedals, the belts and the wall behind the seats. One cylinder on top of the dash in the frames is left out. Faces on the screens are blank outlines.

The kernel's exact check of the whole assembly found no overlaps. The cabin was fitted to the body by eye.

## The 2099 cabin

`cabin99/` holds 62 parts and `cabin_99`, the assembly that places them. `pack.py` turns them into `cabin99.bin`, and `../cabin99.js` puts them together, with their materials, for both `../live.html` and `../fly.html`.

**Seen** in one production still: the seats and their hinges, the door rings, the toe boards, the hoses, and the tray and lamp behind the seats. **Worked out:** the dash, its screens and dials, the overhead panel, the console, the hand controls, the pedals, the floor, the belts, the bulkhead and the door linings. They follow the police control wall the same art department built.

Many of these parts are seated into one another on purpose, cushions into shells and screens into the dash. The kernel's overlap check was used to find the ones that clashed, not to show that none touch.

## The bodies

`../bodies/` holds the outsides and cabins, read out of the flight page (`../fly.html`), grouped by the piece that moves, and thinned.

- `1982.glb` is the 2019 car, named here for the film's release. It is this site's own model, from Bill Skinner's sheets of 1980.
- `k.glb` is [K's Blade Runner Spinner](https://sketchfab.com/models/d5f947e6e7304c62a1b9bab9ced9f68d) by Lor.Hang.Chuan, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: cut into parts, fitted to the drawing, repainted, its dash, seats, console, sticks and screens replaced by the parts here, its cabin floor and bulkhead put away, and the roof of its rear wheel well opened so that the wheel can fold.
- `2099.glb` is traced from photographs of the production's design model.

Equipment on the roofs of the 2019 and 2099 cars is left off. The full references are on the page in `../index.html`.
