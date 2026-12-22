# The police spinners, part by part

Modelled in Claude 3D Builds, in mm, x forward, y left, z up. `parts/` holds what is inside the cars: 65 parts and the eight assemblies that place them. `pack.py` turns their STL exports into `parts.bin`, which the page loads. `../motion.js` moves them.

The assemblies (`engine`, `car_1982`, `car_1982_up`, `car_k`, `car_2099`, `cabin_k`, `lift`, `strut`) were checked for overlaps with the kernel's exact check, and none were found. `p_belt` and `n_trim` sit against the meshes in `../bodies/`, so they were fitted by eye. Nothing here has been checked for strength, and none of it is a drawing to build from.

**On record:** the 2019 car was built on a Volkswagen chassis; the engine's 85.5 mm bore, 69 mm stroke and 137 mm rods, and that it is a flat four cooled by a fan; K's cars were fiberglass over welded frames, and the third wheel folds under the tail.

**Worked out:** everything else. The links, arms and fork that fold the wheels, the gas struts and hinges, the floor pan, both frames, the lift fans, the power cells and the dock. Inside K's car: the seats, belts, rails, dash, center console, pedals and overhead panel. The 2019 car's belts and the 2099 car's pillar trim.

## The bodies

`../bodies/` holds the outsides and cabins, read out of the flight page (`../fly.html`), grouped by the piece that moves, and thinned.

- `1982.glb` is the 2019 car, named here for the film's release. It is this site's own model, from Bill Skinner's sheets of 1980.
- `k.glb` is [K's Blade Runner Spinner](https://sketchfab.com/models/d5f947e6e7304c62a1b9bab9ced9f68d) by Lor.Hang.Chuan, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: cut into parts, fitted to the drawing, repainted, its dash, seats and console replaced by the parts here (its sticks, cabin shell and screen housings are kept), its screens overlaid, and the roof of its rear wheel well opened so that the wheel can fold.
- `2099.glb` is traced from photographs of the production's design model.

Equipment on the roofs of the 2019 and 2099 cars is left off. The full references are on the page in `../index.html`.
