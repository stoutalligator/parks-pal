# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-119.61, 34.017, -119.527, 34.084), (-120.127, 33.951, -119.992, 34.044), (-119.404, 33.983, -119.338, 34.045)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'CHIS'
OSM = True

TRAILS = {
    'cavern-point': dict(type='loop', head='Scorpion Anchorage', miles=1.5, src='osm',
        legs=[(['Cavern Point Loop Trail'], [(-119.558178, 34.048805), (-119.557829, 34.049653), (-119.557223, 34.051393), (-119.559316, 34.05266), (-119.561974, 34.053293), (-119.564251, 34.054034), (-119.565965, 34.052497), (-119.566166, 34.051527), (-119.563986, 34.050344), (-119.563013, 34.048808)])]),
    'cherry-canyon': dict(type='outAndBack', head='Prisoners Harbor area', miles=1.75,
        legs=[(['Cherry Canyon Trail'], [(-120.044237, 33.993155), (-120.045693, 33.993564), (-120.048206, 33.993412), (-120.049767, 33.991854), (-120.051308, 33.990077), (-120.053053, 33.99066), (-120.053716, 33.992799), (-120.05535, 33.99449), (-120.056833, 33.996299), (-120.056814, 33.994877), (-120.05857, 33.996072), (-120.060621, 33.997241), (-120.060623, 33.999144), (-120.059149, 34.000656)])]),
    'inspiration-point': dict(type='outAndBack', head='East Anacapa landing', miles=0.75,
        legs=[(['Inspiration Point'], [(-119.367941, 34.014564), (-119.370239, 34.01363), (-119.372513, 34.012821), (-119.37419, 34.012937)])]),
    'lobo-canyon': dict(type='outAndBack', head='Bechers Bay Pier', miles=4.5, src='osm',
        legs=[(['*'], [(-120.0512, 34.0071), (-120.0971, 34.014)])]),
    'potato-harbor': dict(type='outAndBack', head='Scorpion Beach', miles=2.5, src='osm',
        legs=[(['Cavern Point Loop Trail', 'North Bluff Trail'], [(-119.558178, 34.048805), (-119.56617, 34.05153), (-119.58874, 34.04826)])]),
    'torrey-pines': dict(type='outAndBack', head='Bechers Bay pier', miles=2.5,
        legs=[(['osm:*'], [(-120.0474, 34.00548), (-120.01893, 33.9837)])]),
    # no single matching route
    'signal-peak': dict(type='mapOnly', head='Prisoners Harbor', pin=(-119.686, 34.019)),
    # no trail of this name
    'water-canyon': dict(type='mapOnly', head='Water Canyon Trail', pin=(-120.045, 33.994)),
}
