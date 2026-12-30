# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-170.749, -14.317, -170.631, -14.211)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'NPSA'
OSM = True

TRAILS = {
    'lower-sauma-ridge': dict(type='outAndBack', head='Afono Pass road', miles=0.2,
        legs=[(['osm:Lower Sauma Ridge Trail'], [(-170.6615, -14.24858), (-170.66121, -14.24619)])]),
    'mount-alava': dict(type='outAndBack', head='Fagasa Pass', miles=1.75,
        legs=[(['Alava Ridge 4wd Road'], [(-170.713104, -14.28372), (-170.713562, -14.282439), (-170.714584, -14.281375), (-170.715149, -14.280042), (-170.71701, -14.280928), (-170.71907, -14.280474), (-170.717865, -14.279967), (-170.716156, -14.278817), (-170.714645, -14.277295), (-170.712769, -14.275974), (-170.711609, -14.274262), (-170.711411, -14.272481), (-170.710541, -14.270604), (-170.709656, -14.268744), (-170.707962, -14.26727), (-170.706146, -14.266438), (-170.704391, -14.265429), (-170.702469, -14.265072), (-170.700439, -14.265653), (-170.698654, -14.265478), (-170.696533, -14.265145), (-170.69455, -14.265118), (-170.692322, -14.264979), (-170.690247, -14.264647), (-170.688141, -14.265371), (-170.687149, -14.264771)])]),
    'tuafanua': dict(type='loop', head='Vatia village', miles=1.8,
        legs=[(['Tuafanua Trail'], [(-170.673508, -14.24574), (-170.675249, -14.245699), (-170.676397, -14.244992), (-170.676974, -14.24445), (-170.67764, -14.244272), (-170.678025, -14.244479), (-170.676928, -14.244284), (-170.676471, -14.244907), (-170.675696, -14.245613), (-170.67357, -14.245641), (-170.673508, -14.24574)])]),
    'pola-island': dict(type='outAndBack', head='Vatia village', miles=0.25, src='osm',
        legs=[(['Pola Island Trail'], [(-170.672674, -14.24495), (-170.671872, -14.24375), (-170.670995, -14.241104)])]),
    'wwii-heritage': dict(type='outAndBack', head='Utulei / Blunts Point area', miles=0.38, src='osm',
        legs=[(['WWII Heritage Trail'], [(-170.68538, -14.278616), (-170.686509, -14.279306), (-170.687453, -14.281581), (-170.688813, -14.283063), (-170.68869, -14.284645), (-170.687044, -14.284956), (-170.684901, -14.285137), (-170.683546, -14.286343), (-170.6817, -14.287104), (-170.679761, -14.28637), (-170.67785, -14.285365), (-170.677545, -14.285314)])]),
    # no trail of this name in any source
    'craggy-point': dict(type='mapOnly', head='Craggy Point Trail', pin=(-170.673, -14.252)),
    # no defined trail line
    'vatia': dict(type='mapOnly', head='Vatia Village', pin=(-170.671, -14.248)),
    # beach walk with no line
    'ofu-beach': dict(type='mapOnly', head='Ofu Beach Trail', pin=(-169.658, -14.178)),
}
