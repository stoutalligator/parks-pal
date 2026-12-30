# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-106.334, 32.759, -106.181, 32.866)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'WHSA'

TRAILS = {
    'alkali-flat': dict(type='loop', head='Alkali Flat Trailhead (end of Dunes Drive)', miles=5.0,
        legs=[(['Alkali Flat Trail'], [(-106.273102, 32.820515), (-106.275327, 32.821609), (-106.277855, 32.821842), (-106.280372, 32.821637), (-106.282705, 32.821274), (-106.28509, 32.821565), (-106.287292, 32.82205), (-106.288514, 32.823854), (-106.290224, 32.824777), (-106.292455, 32.824567), (-106.294909, 32.824005), (-106.296492, 32.825334), (-106.298432, 32.826439), (-106.299885, 32.828149), (-106.301074, 32.830072), (-106.30252, 32.831792), (-106.303965, 32.833372), (-106.301474, 32.833922), (-106.299097, 32.834557), (-106.296694, 32.835115), (-106.294405, 32.835592), (-106.291812, 32.835425), (-106.28947, 32.835214), (-106.287322, 32.83423), (-106.285749, 32.832582), (-106.283554, 32.831525), (-106.281182, 32.830794), (-106.279304, 32.829349), (-106.278652, 32.827362), (-106.27758, 32.825437), (-106.276077, 32.823725), (-106.275062, 32.821777), (-106.273102, 32.820515)])]),
    'backcountry-loop': dict(type='loop', head='Backcountry Camping Trailhead', miles=2.0,
        legs=[(['Backcountry Camping Loop Trail'], [(-106.264283, 32.809782), (-106.265583, 32.808544), (-106.267798, 32.809334), (-106.270278, 32.80965), (-106.272158, 32.808195), (-106.274218, 32.807739), (-106.275413, 32.80606), (-106.273195, 32.805004), (-106.27077, 32.804629), (-106.268412, 32.804985), (-106.266895, 32.80643), (-106.265392, 32.80813), (-106.264283, 32.809782)])]),
    'dune-life': dict(type='loop', head='Dune Life Trailhead', miles=1.0,
        legs=[(['Dune Life Nature Trail'], [(-106.212624, 32.793553), (-106.211989, 32.792078), (-106.21128, 32.790163), (-106.213112, 32.788735), (-106.214354, 32.790018), (-106.21321, 32.790573), (-106.212712, 32.791803), (-106.212624, 32.793553)])]),
    'interdune-boardwalk': dict(type='outAndBack', head='Interdune Boardwalk parking', miles=0.2,
        legs=[(['Interdune Boardwalk'], [(-106.239058, 32.793918), (-106.238558, 32.795891), (-106.238148, 32.796095)])]),
    'playa': dict(type='outAndBack', head='Playa Trailhead', miles=0.25,
        legs=[(['Playa Trail'], [(-106.211584, 32.79563), (-106.210924, 32.797256), (-106.211613, 32.798048)])]),
    # ranger-led tour with no trail line
    'lake-lucero': dict(type='mapOnly', head='Lake Lucero', pin=(-106.417, 32.694)),
    # ranger-led walk with no set route
    'sunset-stroll': dict(type='mapOnly', head='Sunset Stroll meeting area (Dunes Drive)', pin=(-106.2645, 32.8105)),
    # no trail line in any source
    'yucca-picnic': dict(type='mapOnly', head='Yucca Picnic Area', pin=(-106.258, 32.811)),
}
