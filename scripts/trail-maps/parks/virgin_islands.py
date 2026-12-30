# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-64.827, 18.269, -64.673, 18.397)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'VIIS'

TRAILS = {
    'bordeaux-mountain': dict(type='outAndBack', head='Lameshur Bay', miles=1.0,
        legs=[(['Bordeaux Mountain Trail'], [(-64.725895, 18.322014), (-64.724535, 18.323176), (-64.723735, 18.325495), (-64.723881, 18.327679), (-64.72275, 18.329676), (-64.723558, 18.331741), (-64.7241, 18.332888)])]),
    'caneel-hill': dict(type='outAndBack', head='Cruz Bay', miles=1.1,
        joins=[[(-64.792707, 18.338127), (-64.793097, 18.338216)]],
        legs=[(['Lind Point-Caneel Hill Trail', 'Lind Point Trail', 'Upper Lind Point Trail'], [(-64.782873, 18.34193), (-64.782679, 18.340736), (-64.780596, 18.339996), (-64.778298, 18.339473), (-64.779923, 18.337775), (-64.781341, 18.336809), (-64.783605, 18.336083), (-64.785877, 18.336801), (-64.787702, 18.337233), (-64.789029, 18.337431), (-64.790111, 18.337204), (-64.791365, 18.335781), (-64.791532, 18.333909), (-64.79172, 18.333397)])]),
    'francis-bay': dict(type='outAndBack', head='Francis Bay', miles=0.25,
        legs=[(['Francis Bay Trail'], [(-64.740946, 18.365255), (-64.742467, 18.36621), (-64.743924, 18.366603), (-64.743098, 18.364626), (-64.743107, 18.36377)])]),
    'lind-point': dict(type='outAndBack', head='Cruz Bay Visitor Center', miles=0.55,
        legs=[(['Lind Point Trail', 'Upper Lind Point Trail', 'Lower Lind Point Trail'], [(-64.793956, 18.333443), (-64.794752, 18.335123), (-64.796564, 18.335497), (-64.796957, 18.336281), (-64.795123, 18.337263), (-64.792868, 18.337886), (-64.791496, 18.339489), (-64.790556, 18.340558)])]),
    'ram-head': dict(type='outAndBack', head='Salt Pond Bay', miles=1.0,
        legs=[(['Ram Head Trail'], [(-64.704884, 18.307861), (-64.706377, 18.306897), (-64.70544, 18.304724), (-64.703619, 18.304175), (-64.702897, 18.302108), (-64.70274, 18.300354), (-64.702957, 18.29922), (-64.703147, 18.299011)])]),
    'reef-bay': dict(type='outAndBack', head='Reef Bay Trailhead (Centerline Road)', miles=2.2,
        legs=[(['Reef Bay Trail'], [(-64.742415, 18.347585), (-64.741596, 18.345917), (-64.741891, 18.34426), (-64.741699, 18.342067), (-64.740974, 18.339562), (-64.740435, 18.337669), (-64.739462, 18.335058), (-64.739624, 18.332355), (-64.740865, 18.330468), (-64.741707, 18.329897), (-64.743214, 18.326187), (-64.745064, 18.324156), (-64.746798, 18.324556), (-64.747455, 18.324592)])]),
    'yawzi-point': dict(type='outAndBack', head='Little Lameshur Bay', miles=0.25,
        legs=[(['Yawzi Point Trail'], [(-64.725364, 18.320248), (-64.724925, 18.318278), (-64.725263, 18.316355), (-64.725698, 18.315894)])]),
    # a short walk round the ruins, no line of its own
    'annaberg': dict(type='mapOnly', head='Annaberg Sugar Plantation Loop', pin=(-64.752, 18.364)),
}
