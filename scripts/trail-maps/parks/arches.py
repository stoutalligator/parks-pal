BOXES = [(-109.66, 38.66, -109.50, 38.84)]
RIVERS = ['Salt Wash', 'Courthouse Wash']
LAKES = True
ROADS = True

DG = ['Devils Garden', 'Primitive Loop', 'Landscape Arch', 'Navajo Arch', 'Partition Arch', 'Pine Tree Arch', 'Dark Angel Trail']
DGTH = (-109.59498, 38.78287)
FORK = (-109.59761, 38.78534)
PINE = (-109.59876, 38.78748)
JUNCTION = (-109.60443, 38.79052)
ARCH = (-109.60693, 38.79113)
SPURS = (-109.61025, 38.79419)

TRAILS = {
    'delicate-arch': dict(type='outAndBack', head='Wolfe Ranch Trailhead', miles=1.5, legs=[
        (['Delicate Arch Trail'], [(-109.51983, 38.73608), (-109.49916, 38.7436)])]),
    # The full hike: the primitive loop with its side trails to the arches, which is where the 7.2 miles comes from.
    'devils-garden': dict(type='loop', head='Devils Garden Trailhead', miles=7.2, legs=[
        (DG, [DGTH, FORK, PINE, FORK, JUNCTION, ARCH, (-109.60613, 38.79115), SPURS, (-109.60853, 38.79178), SPURS,
              (-109.60912, 38.79123), SPURS, (-109.62103, 38.79943)]),
        (DG, [(-109.62134, 38.79957), (-109.62726, 38.80116), (-109.62134, 38.79957), (-109.61914, 38.80381), JUNCTION, DGTH])]),
    'windows': dict(type='loop', head='Windows Trailhead', miles=1.0, legs=[
        (['Windows', 'Windows Sand Loop', 'North Window'], [(-109.53668, 38.68712), (-109.53341, 38.68484), (-109.53208, 38.68758), (-109.53642, 38.68749)])]),
    'landscape-arch': dict(type='outAndBack', head='Devils Garden Trailhead', miles=0.8, legs=[
        (['Devils Garden', 'Landscape Arch'], [DGTH, (-109.604658, 38.790518)])]),
    'double-o-arch': dict(type='outAndBack', head='Devils Garden Trailhead', miles=2.1, legs=[
        (['Devils Garden', 'Primitive Loop', 'Landscape Arch'], [DGTH, ARCH, (-109.62103, 38.79943)])]),
    'broken-arch': dict(type='outAndBack', head='Sand Dune and Broken Arch Trailhead', miles=0.65, legs=[
        (['Sand Dune and Broken Arch Access', 'Broken Arch Connector', 'Broken Arch'], [(-109.58332, 38.76478), (-109.583947, 38.77171)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'ARCH'
OSM = True
TRAILS.update({
    'park-avenue': dict(type='outAndBack', head='Park Avenue Viewpoint', miles=1.0, src='osm',
        legs=[(['Park Avenue Trail'], [(-109.599933, 38.636703), (-109.600456, 38.635075), (-109.600594, 38.632703), (-109.601126, 38.630766), (-109.60105, 38.628621), (-109.600051, 38.626681), (-109.599788, 38.624748), (-109.599715, 38.624622)])]),
    # ranger-guided maze with no set route
    'fiery-furnace': dict(type='mapOnly', head='Fiery Furnace Viewpoint', pin=(-109.5655, 38.7432)),
    # no trail line in USGS or NPS; OSM has only the 4WD road
    'tower-arch': dict(type='mapOnly', head='Tower Arch Trail', pin=(-109.668, 38.793)),
})
