BOXES = [(-68.29, 44.30, -68.16, 44.39)]
RIVERS = []
LAKES = True
ROADS = True
SEA = True  # paint ground at sea level as water

# USGS gives no trail names in Acadia, so routes are fixed by waypoints (lng, lat) on the unnamed lines.
TRAILS = {
    'cadillac-mountain': dict(type='outAndBack', head='Cadillac North Ridge Trailhead', miles=2.2, legs=[
        ('*', [(-68.229517, 44.378564), (-68.224733, 44.352636)])]),
    'jordan-pond': dict(type='loop', head='Jordan Pond House', miles=3.3, legs=[
        ('*', [(-68.254826, 44.3219), (-68.256465, 44.326182), (-68.260468, 44.333545), (-68.25921, 44.340091), (-68.253606, 44.3357), (-68.25189, 44.328636), (-68.250556, 44.323618), (-68.253834, 44.322909), (-68.254826, 44.3219)])]),
    'gorham-mountain': dict(type='outAndBack', head='Gorham Mountain Trailhead', miles=0.9, legs=[
        ('*', [(-68.19186, 44.31664), (-68.193205, 44.327031)])]),
    'beehive': dict(type='loop', head='Bowl Trailhead (Sand Beach)', miles=1.4, legs=[
        ('*', [(-68.185224, 44.33153), (-68.187601, 44.33164), (-68.188049, 44.33376), (-68.190147, 44.33432), (-68.192483, 44.33565), (-68.191336, 44.3335), (-68.191014, 44.33196), (-68.187601, 44.33164), (-68.185224, 44.33153)])]),
    'great-head': dict(type='loop', head='Great Head Trailhead (Schooner Head Road)', miles=1.8, legs=[
        ('*', [(-68.178644, 44.333818), (-68.180551, 44.329682), (-68.178072, 44.325909), (-68.174703, 44.328182), (-68.177627, 44.330409), (-68.178644, 44.333818)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'ACAD'
OSM = True
TRAILS.update({
    'jordan-cliffs': dict(type='outAndBack', head='Jordan Cliffs Trail near the Jordan Pond Carry', miles=1.8, src='osm',
        legs=[(['Jordan Cliffs Trail'], [(-68.264568, 44.339407), (-68.263773, 44.337467), (-68.26286, 44.335413), (-68.263016, 44.333551), (-68.263219, 44.331385), (-68.262344, 44.329016), (-68.26204, 44.326909), (-68.261191, 44.324871), (-68.2604, 44.322733), (-68.260292, 44.321502)])]),
    'ocean-path': dict(type='outAndBack', head='Sand Beach parking', miles=2.2, src='osm',
        joins=[[(-68.184926, 44.329829), (-68.184441, 44.329712)]],
        legs=[(['Ocean Path'], [(-68.184991, 44.330057), (-68.184732, 44.328079), (-68.186327, 44.326279), (-68.186822, 44.323719), (-68.188547, 44.321731), (-68.189757, 44.319368), (-68.191233, 44.317394), (-68.190779, 44.315299), (-68.191198, 44.313184), (-68.189343, 44.311166), (-68.189329, 44.309379), (-68.189538, 44.30754), (-68.192234, 44.307015), (-68.193125, 44.307791)])]),
    'precipice': dict(type='outAndBack', head='Precipice parking area (Park Loop Road)', miles=1.05, src='osm',
        legs=[(['The Precipice Trail'], [(-68.187922, 44.349511), (-68.189758, 44.349651), (-68.189891, 44.351366), (-68.191159, 44.349447), (-68.19345, 44.350451), (-68.193968, 44.350687)])]),
    'south-bubble': dict(type='outAndBack', head='Bubble Rock parking area', miles=0.3, src='osm',
        legs=[(['Bubbles Divide', 'Bubbles Trail'], [(-68.250237, 44.341112), (-68.252161, 44.341651), (-68.254371, 44.342312), (-68.254295, 44.340572), (-68.253619, 44.33932)])]),
})
