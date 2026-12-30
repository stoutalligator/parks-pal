# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-107.781, 38.516, -107.656, 38.625)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'BLCA'

TRAILS = {
    'chasm-view': dict(type='outAndBack', head='Chasm View parking (North Rim)', miles=0.15,
        legs=[(['Chasm View Trail'], [(-107.708902, 38.584856), (-107.711136, 38.583949)])]),
    'north-vista': dict(type='outAndBack', head='North Rim Ranger Station', miles=3.5,
        legs=[(['North Vista Trail'], [(-107.70521, 38.586748), (-107.706764, 38.588361), (-107.708244, 38.590003), (-107.710425, 38.590605), (-107.712268, 38.591432), (-107.714231, 38.591049), (-107.716537, 38.590779), (-107.718478, 38.589954), (-107.720556, 38.589316), (-107.722821, 38.589651), (-107.725305, 38.590363), (-107.727079, 38.589542), (-107.728086, 38.587974), (-107.730237, 38.589212), (-107.731885, 38.590583), (-107.733633, 38.590957), (-107.734381, 38.591818), (-107.73687, 38.59249), (-107.734596, 38.593309), (-107.732323, 38.594402), (-107.733379, 38.594675), (-107.735261, 38.595239), (-107.735808, 38.595019)])]),
    'oak-flat': dict(type='loop', head='South Rim Visitor Center', miles=2.0,
        legs=[(['Oak Flat Trail', 'Rim Rock Trail'], [(-107.686858, 38.555001), (-107.689198, 38.554276), (-107.689682, 38.555216), (-107.69057, 38.555709), (-107.691822, 38.55527), (-107.693287, 38.554971), (-107.694425, 38.554863), (-107.692165, 38.554235), (-107.689609, 38.554231), (-107.687438, 38.554835), (-107.686858, 38.555001)])]),
    'rim-rock': dict(type='outAndBack', head='South Rim Visitor Center', miles=0.9,
        legs=[(['Rim Rock Trail'], [(-107.68582, 38.554277), (-107.685526, 38.552284), (-107.686322, 38.550414), (-107.687774, 38.549146), (-107.68747, 38.5485), (-107.68822, 38.54568), (-107.68864, 38.54475)])]),
    'uplands': dict(type='outAndBack', head='North Vista trailhead (North Rim)', miles=2.25,
        legs=[(['Uplands Trail'], [(-107.688219, 38.545676), (-107.689679, 38.547323), (-107.691783, 38.547022), (-107.69168, 38.549106), (-107.690738, 38.550952), (-107.690094, 38.552648), (-107.689891, 38.554274)])]),
    'warner-point': dict(type='outAndBack', head='High Point parking (end of South Rim Road)', miles=0.75,
        legs=[(['Warner Point Nature Trail'], [(-107.741847, 38.562456), (-107.744252, 38.562575), (-107.746449, 38.563497), (-107.748073, 38.563657), (-107.749907, 38.56519), (-107.751016, 38.566754), (-107.750756, 38.566837)])]),
    # unmaintained scramble, no line
    'gunnison-route': dict(type='mapOnly', head='South Rim Visitor Center', pin=(-107.6866, 38.5554)),
    # unmaintained scramble, no line
    'sob-draw': dict(type='mapOnly', head='SOB Draw Route', pin=(-107.724, 38.579)),
}
