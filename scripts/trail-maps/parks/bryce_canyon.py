BOXES = [(-112.28, 37.46, -112.13, 37.67)]
RIVERS = []
ROADS = True

BRYCE_POINT = (-112.156883, 37.604326)
SUNSET = (-112.166084, 37.622663)
SUNRISE = (-112.164009, 37.627671)
FAIRYLAND = (-112.147399, 37.649158)

TRAILS = {
    'navajo-loop': dict(type='loop', head='Sunset Point', miles=1.3, legs=[
        (['Navajo Loop Trail', 'Rim Trail'], [SUNSET, (-112.165914, 37.621762), (-112.162004, 37.618231), (-112.164746, 37.621976), SUNSET])]),
    'queens-garden': dict(type='outAndBack', head='Sunrise Point', miles=0.9, legs=[
        (['Queens Garden Trail', 'Rim Trail'], [SUNRISE, (-112.161727, 37.625955)])]),
    'fairyland-loop': dict(type='loop', head='Fairyland Point', miles=8.0, legs=[
        (['Fairyland Loop Trail', 'Rim Trail'], [FAIRYLAND, (-112.133285, 37.637769), (-112.145984, 37.633494), (-112.154146, 37.635622),
                                                 (-112.162673, 37.631912), (-112.164224, 37.641811), FAIRYLAND])]),
    'rim-trail': dict(type='oneWay', head='Bryce Point', miles=5.5, legs=[
        (['Rim Trail', 'Rim Trail (Seasonal)'], [BRYCE_POINT, SUNSET, SUNRISE, FAIRYLAND])]),
    'peekaboo-loop': dict(type='loop', head='Bryce Point', miles=5.5, legs=[
        (['Under the Rim Trail', 'Peekaboo Loop Connector', 'Peekaboo Loop Trail'], [
            BRYCE_POINT, (-112.158912, 37.607544), (-112.161375, 37.610789), (-112.162133, 37.616348), (-112.159159, 37.614228),
            (-112.158912, 37.607544), BRYCE_POINT])]),
    'under-the-rim': dict(type='oneWay', head='Bryce Point', miles=22.9, legs=[
        (['Under the Rim Trail'], [BRYCE_POINT, (-112.236785, 37.474927)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'BRCA'
OSM = True
TRAILS.update({
    'mossy-cave': dict(type='outAndBack', head='Mossy Cave Trailhead (Highway 12)', miles=0.4, src='osm',
        legs=[(['Mossy Cave Trail'], [(-112.110203, 37.665714), (-112.112368, 37.665023), (-112.114463, 37.664189), (-112.11465, 37.663625)])]),
    'tower-bridge': dict(type='outAndBack', head='Sunrise Point', miles=1.5, src='osm',
        legs=[(['Fairyland Loop Trail', 'Rim Trail'], [(-112.147604, 37.649347), (-112.147847, 37.647508), (-112.150304, 37.64619), (-112.153165, 37.645482), (-112.154969, 37.643742), (-112.155852, 37.641667), (-112.157846, 37.641002), (-112.159464, 37.642738), (-112.161999, 37.642571), (-112.164589, 37.642353), (-112.164689, 37.642047)])]),
})
