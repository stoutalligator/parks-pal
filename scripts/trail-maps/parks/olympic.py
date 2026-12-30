BOXES = [(-123.96, 47.80, -123.66, 47.90), (-123.57, 47.95, -123.49, 47.99), (-123.86, 47.89, -123.70, 47.97), (-124.73, 48.03, -124.62, 48.17), (-123.81, 48.04, -123.76, 48.07), (-123.89, 47.45, -123.82, 47.50)]
RIVERS = ['Hoh River', 'Sol Duc River', 'Barnes Creek', 'Quinault River', 'Ozette River']
LAKES = True
ROADS = True

SOLDUC = (-123.83489, 47.95495)
FALLS = (-123.81924, 47.95157)

TRAILS = {
    'hoh-river': dict(type='oneWay', head='Hoh Rain Forest Visitor Center', miles=17.3, legs=[
        (['HOH RIVER TRAIL'], [(-123.93328, 47.8612), (-123.69107, 47.8321)])]),
    'hurricane-hill': dict(type='outAndBack', head='Hurricane Hill Trailhead', miles=1.6, legs=[
        (['HURRICANE HILL NATURE TRAIL'], [(-123.51782, 47.97655), (-123.52905, 47.99032)])]),
    'sol-duc-falls': dict(type='outAndBack', head='Sol Duc Trailhead', miles=0.8, legs=[
        (['SOL DUC FALLS NATURE TRAIL'], [SOLDUC, FALLS])]),
    'hall-of-mosses': dict(type='loop', head='Hoh Rain Forest Visitor Center', miles=0.8, legs=[
        (['HALL OF MOSSES NATURE TRAIL'], [(-123.934203, 47.86142), (-123.933521, 47.861681), (-123.933108, 47.863961), (-123.932022, 47.863654), (-123.933521, 47.861681), (-123.934203, 47.86142)])]),
    'marymere-falls': dict(type='outAndBack', head='Storm King Ranger Station (Lake Crescent)', miles=0.9, legs=[
        (['MARYMERE FALLS NATURE TRAIL', 'MARYMERE FALLS LOOP'], [(-123.78922, 48.05816), (-123.78859, 48.05046)])]),
    'high-divide-loop': dict(type='loop', head='Sol Duc Trailhead', miles=19.3, legs=[
        (['SOL DUC FALLS NATURE TRAIL', 'DEER LAKE TRAIL', 'HIGH DIVIDE TRAIL', 'SOL DUC RIVER TRAIL'], [
            SOLDUC, FALLS, (-123.82266, 47.92695), (-123.79316, 47.91279), (-123.77834, 47.90432), (-123.75131, 47.90739),
            (-123.73301, 47.91082), (-123.74299, 47.93076), (-123.82095, 47.95213), SOLDUC])]),
    'quinault-rainforest': dict(type='loop', head='Quinault Rain Forest Ranger Area', miles=4.0, legs=[
        (['QUINAULT LOOP'], [(-123.84599, 47.46828), (-123.84309, 47.46118), (-123.85986, 47.46008), (-123.85918, 47.46232),
                             (-123.85259, 47.46514), (-123.84599, 47.46828)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'OLYM'
TRAILS.update({
    # no line in any source for the 3 mile beach leg between Cape Alava and Sand Point
    'ozette-triangle': dict(type='mapOnly', head='Ozette Triangle Trail', pin=(-124.669, 48.153)),
})
