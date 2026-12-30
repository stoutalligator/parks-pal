# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-80.71, 25.351, -80.576, 25.455), (-81.07, 25.102, -80.919, 25.172), (-80.881, 25.183, -80.821, 25.244), (-80.864, 25.293, -80.802, 25.354), (-80.814, 25.411, -80.753, 25.471), (-80.80, 25.64, -80.74, 25.77)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'EVER'
OSM = True

TRAILS = {
    'anhinga': dict(type='loop', head='Royal Palm Visitor Center', miles=0.8,
        legs=[(['Anhinga Trail'], [(-80.60955, 25.382574), (-80.607948, 25.382011), (-80.606349, 25.383055), (-80.605582, 25.382768), (-80.607401, 25.382039), (-80.60955, 25.382574)])]),
    'coastal-prairie': dict(type='oneWay', head='Flamingo Campground trailhead', miles=7.5,
        legs=[(['Coastal Prairie Trail'], [(-80.948542, 25.136672), (-80.95062, 25.137406), (-80.952396, 25.137416), (-80.955728, 25.137185), (-80.958414, 25.137046), (-80.961201, 25.13685), (-80.963232, 25.136516), (-80.967226, 25.136573), (-80.969998, 25.137512), (-80.971993, 25.138229), (-80.974427, 25.139024), (-80.979112, 25.14007), (-80.989599, 25.141923), (-80.993815, 25.142019), (-80.996431, 25.142108), (-81.003311, 25.142117), (-81.006865, 25.141705), (-81.018888, 25.138083), (-81.021963, 25.136608), (-81.025995, 25.13521), (-81.031516, 25.133898), (-81.038963, 25.132094), (-81.039824, 25.131923)])]),
    'gumbo-limbo': dict(type='loop', head='Royal Palm Visitor Center', miles=0.4,
        legs=[(['Gumbo Limbo Trail'], [(-80.609566, 25.382012), (-80.611013, 25.38132), (-80.61108, 25.381991), (-80.610025, 25.38226)])]),
    'pinelands': dict(type='loop', head='Pinelands trailhead (Main Park Road)', miles=0.4,
        legs=[(['Pinelands Trail'], [(-80.679615, 25.423203), (-80.680413, 25.424948), (-80.679441, 25.424468), (-80.679615, 25.423203)])]),
    'west-lake': dict(type='loop', head='West Lake parking', miles=0.5,
        legs=[(['FLWL West Lake Boardwalk'], [(-80.850746, 25.214317), (-80.851458, 25.212694), (-80.850632, 25.213632), (-80.850746, 25.214317)])]),
    'long-pine-key': dict(type='outAndBack', head='Long Pine Key Campground', miles=6.3, src='osm',
        legs=[(['Long Pine Key Nature Trail', 'osm:'], [(-80.654577, 25.403514), (-80.656787, 25.403449), (-80.660087, 25.403308), (-80.662998, 25.401682), (-80.665192, 25.40099), (-80.66765, 25.401347), (-80.669469, 25.401382), (-80.672265, 25.402274), (-80.673061, 25.402891), (-80.676255, 25.404508), (-80.679145, 25.404079), (-80.679697, 25.4039), (-80.69182, 25.401884), (-80.720764, 25.427386), (-80.72377, 25.427587)])]),
    'mahogany-hammock': dict(type='loop', head='Mahogany Hammock parking', miles=0.4, src='osm',
        legs=[(['Mahogany Hammock Boardwalk Trail'], [(-80.832025, 25.323637), (-80.833776, 25.323273), (-80.832649, 25.322531), (-80.832025, 25.323637)])]),
    'pa-hay-okee': dict(type='loop', head='Pa-hay-okee parking', miles=0.2, src='osm',
        legs=[(['Pa-hay-okee Trail'], [(-80.78361, 25.440864), (-80.783357, 25.440939), (-80.78361, 25.440864)])]),
    # the paved tram road loop, clockwise from the visitor center: west leg to the tower, east leg back
    'shark-valley': dict(type='loop', head='Shark Valley Visitor Center', miles=15.0,
        legs=[(['NWST RTE 224 Shark Valley Loop Road'], [(-80.764213, 25.756764), (-80.765655, 25.756636), (-80.766912, 25.748589), (-80.766403, 25.657745), (-80.763132, 25.678257), (-80.764213, 25.756764)])]),
}
