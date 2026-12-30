BOXES = [(-121.95, 46.90, -121.72, 47.02), (-121.83, 46.73, -121.70, 46.81), (-121.72, 46.84, -121.49, 46.93)]
RIVERS = ['Carbon River', 'Paradise River', 'Nisqually River', 'Van Trump Creek', 'Fryingpan Creek', 'White River', 'Spray Creek']
LAKES = True
ROADS = True

PARADISE = (-121.7365, 46.7865)
MOWICH = (-121.86329, 46.93376)

TRAILS = {
    'skyline': dict(type='loop', head='Paradise', miles=5.5, legs=[
        (['Skyline', 'High Skyline', 'Skyline Spur'], [PARADISE, (-121.72899, 46.80245), (-121.72273, 46.79891), (-121.71941, 46.79017), PARADISE])]),
    'tolmie-peak': dict(type='outAndBack', head='Mowich Lake', miles=3.25, legs=[
        (['Mowich Access', 'Wonderland', 'Tolmie Peak'], [MOWICH, (-121.86818, 46.95064), (-121.88097, 46.95736)])]),
    'comet-falls': dict(type='outAndBack', head='Comet Falls Trailhead', miles=1.9, legs=[
        (['Comet Falls-Van Trump'], [(-121.78346, 46.77873), (-121.77627, 46.79652)])]),
    'trail-of-shadows': dict(type='loop', head='Longmire', miles=0.7, legs=[
        (['Trail Of The Shadows'], [(-121.813178, 46.750599), (-121.813909, 46.753065), (-121.81588, 46.750421), (-121.814144, 46.749842), (-121.813178, 46.750599)])]),
    'spray-park': dict(type='outAndBack', head='Mowich Lake', miles=4.0, legs=[
        (['Wonderland', 'Mowich Access', 'Spray-Seattle Park Trail'], [MOWICH, (-121.86302, 46.93017), (-121.84502, 46.91599), (-121.81706, 46.921516)])]),
    'summerland': dict(type='outAndBack', head='Fryingpan Creek Trailhead', miles=4.2, legs=[
        (['Wonderland'], [(-121.612613, 46.888826), (-121.659168, 46.864227)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'MORA'
OSM = True
TRAILS.update({
    # Clockwise from Tipsoo Lake: up to Chinook Pass, Pacific Crest Trail south-east, then the loop trail west.
    'naches-peak': dict(type='loop', head='Tipsoo Lake', miles=3.5, src='osm',
        legs=[(['Naches Peak Loop Trail', 'Pacific Crest Trail', ''], [(-121.518697, 46.869836), (-121.515991, 46.872011), (-121.515811, 46.871868), (-121.498892, 46.866004),
                      (-121.496314, 46.86224), (-121.517898, 46.867006), (-121.518697, 46.869836)])]),
    'carbon-river': dict(type='outAndBack', head='Carbon River Entrance', miles=4.0,
        legs=[(['Carbon River Trail'], [(-121.912629, 46.994932), (-121.909794, 46.995249), (-121.906407, 46.995471), (-121.903489, 46.99579), (-121.899852, 46.995922), (-121.896688, 46.995939), (-121.893531, 46.99563), (-121.890373, 46.99572), (-121.887237, 46.995621), (-121.883959, 46.995522), (-121.880924, 46.995349), (-121.877805, 46.995654), (-121.875152, 46.996175), (-121.871589, 46.996248), (-121.868231, 46.996163), (-121.86477, 46.995928), (-121.861386, 46.995187), (-121.858088, 46.995091), (-121.854944, 46.995034), (-121.853075, 46.993284), (-121.850127, 46.992478), (-121.847037, 46.992089), (-121.844435, 46.990973), (-121.842772, 46.98908), (-121.841167, 46.987211), (-121.839674, 46.985209), (-121.838216, 46.983258), (-121.83659, 46.981442), (-121.834954, 46.979482), (-121.833247, 46.977222), (-121.831564, 46.975856), (-121.828948, 46.975057)])]),
})
