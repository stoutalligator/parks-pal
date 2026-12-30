BOXES = [(-111.31, 38.17, -111.14, 38.34)]
RIVERS = ['Fremont River', 'Sulphur Creek']
LAKES = True
ROADS = True

HICKMAN = (-111.2276, 38.28872)
ROCK = (-111.30397, 38.31569)
FORK = (-111.29829, 38.31759)

TRAILS = {
    'hickman-bridge': dict(type='loop', head='Hickman Bridge Trailhead', miles=1.8, legs=[
        (['Hickman Bridge'], [(-111.2276, 38.28872), (-111.22645, 38.28941), (-111.23076, 38.29058), (-111.23284, 38.2903), (-111.23349, 38.291028), (-111.233844, 38.290446), (-111.23284, 38.2903), (-111.23076, 38.29058), (-111.22645, 38.28941), (-111.2276, 38.28872)])]),
    'cassidy-arch': dict(type='outAndBack', head='Grand Wash Trailhead', miles=1.7, legs=[
        (['Grand Wash Trail', 'Cassidy Arch'], [(-111.21565, 38.26377), (-111.21344, 38.26569), (-111.22469, 38.26429), (-111.22581, 38.26112)])]),
    'capitol-gorge': dict(type='outAndBack', head='Capitol Gorge Trailhead', miles=1.0, legs=[
        (['Capitol Gorge', 'Capitol Gorge Spur Trail to Tanks'], [(-111.16848, 38.20953), (-111.15601, 38.214), (-111.1576, 38.21397)])]),
    'chimney-rock': dict(type='loop', head='Chimney Rock Trailhead', miles=3.6, legs=[
        (['Chimney Rock Loop'], [ROCK, FORK, (-111.29748, 38.3138), (-111.28484, 38.31743), FORK, ROCK])]),
    'cohab-canyon': dict(type='outAndBack', head='Cohab Canyon Trailhead (Fruita Campground)', miles=1.7, legs=[
        (['Cohab Canyon'], [(-111.24625, 38.28265), (-111.22704, 38.28795)])]),
    'navajo-knobs': dict(type='outAndBack', head='Hickman Bridge Trailhead', miles=4.7, legs=[
        (['Hickman Bridge', 'Rim Overlook', 'Navajo Knobs'], [HICKMAN, (-111.22645, 38.28941), (-111.24926, 38.29124), (-111.27001, 38.30567)])]),
    'grand-wash': dict(type='outAndBack', head='Grand Wash Trailhead', miles=2.2, legs=[
        (['Grand Wash Trail'], [(-111.21565, 38.26377), (-111.19248, 38.27821)])]),
    'sulphur-creek': dict(type='oneWay', head='Sulphur Creek upper trailhead (Highway 24)', miles=5.8, legs=[
        (['Sulphur Creek'], [(-111.30888, 38.31711), (-111.26184, 38.29147)])]),
}
