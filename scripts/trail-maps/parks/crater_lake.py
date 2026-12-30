# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-122.205, 42.832, -121.986, 43.01), (-122.263, 43.023, -122.18, 43.11)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'CRLA'

TRAILS = {
    'annie-creek': dict(type='loop', head='Mazama Campground amphitheater area', miles=1.7, src='osm', joins=[[(-122.158, 42.8642), (-122.1579, 42.8642)]],
        legs=[(['Annie Creek Trail', 'Annie Creek Connector'], [(-122.1668, 42.869), (-122.158, 42.8642), (-122.1579, 42.8642), (-122.1668, 42.869)])]),
    # From the Mazama Viewpoint pullout on OR 230: Upper Rogue River Trail, then Boundary Springs Trail to the springs.
    'boundary-springs': dict(type='outAndBack', head='Highway 230 pullout', miles=2.5, src='osm',
        legs=[(['Upper Rogue River Trail', 'Boundary Springs Trail'], [(-122.221476, 43.090906), (-122.227311, 43.085747), (-122.230019, 43.0668)])]),
    'cleetwood-cove': dict(type='outAndBack', head='Cleetwood Cove Trailhead (East Rim Drive)', miles=1.1,
        legs=[(['Cleetwood Cove Trail'], [(-122.083344, 42.979623), (-122.083568, 42.979111), (-122.086404, 42.978876), (-122.088898, 42.977677), (-122.088514, 42.977471), (-122.086093, 42.977944), (-122.08798, 42.977029), (-122.089345, 42.975941)])]),
    'garfield-peak': dict(type='outAndBack', head='Crater Lake Lodge', miles=1.7,
        legs=[(['Garfield Peak Trail'], [(-122.140222, 42.909617), (-122.137511, 42.909775), (-122.134412, 42.910393), (-122.132391, 42.909947), (-122.130977, 42.908569), (-122.129045, 42.907288), (-122.127228, 42.906036), (-122.127116, 42.906949), (-122.125624, 42.907174), (-122.123817, 42.905868), (-122.123974, 42.904643), (-122.123217, 42.903845)])]),
    'godfrey-glen': dict(type='loop', head='Godfrey Glen trailhead (Munson Valley Road)', miles=1.1,
        legs=[(['Godfrey Glen Nature Trail'], [(-122.145581, 42.866725), (-122.146603, 42.865319), (-122.148889, 42.863981), (-122.151591, 42.863393), (-122.150417, 42.864744), (-122.150913, 42.865384), (-122.148207, 42.865921), (-122.145652, 42.86632), (-122.145581, 42.866725)])]),
    'mount-scott': dict(type='outAndBack', head='Mount Scott Trailhead (East Rim Drive)', miles=2.2,
        legs=[(['Mount Scott Trail'], [(-122.030076, 42.929044), (-122.029977, 42.927131), (-122.029558, 42.924983), (-122.02918, 42.922837), (-122.029396, 42.920657), (-122.027646, 42.919112), (-122.024857, 42.91867), (-122.021866, 42.918433), (-122.01962, 42.917067), (-122.017385, 42.917516), (-122.019534, 42.918726), (-122.019387, 42.919499), (-122.019044, 42.91998), (-122.018429, 42.920322), (-122.016655, 42.921863), (-122.016217, 42.922856)])]),
    'plaikni-falls': dict(type='outAndBack', head='Plaikni Falls Trailhead (Pinnacles Road)', miles=1.0,
        legs=[(['Plaikni Falls Trail'], [(-122.060714, 42.901872), (-122.06042, 42.903455), (-122.058327, 42.904728), (-122.056298, 42.906242), (-122.053684, 42.905941), (-122.0509, 42.906255), (-122.049128, 42.907856), (-122.048823, 42.909051)])]),
    # Watchman Overlook parking, south along the Rim Trail, then up the peak trail.
    'watchman-peak': dict(type='outAndBack', head='Watchman Overlook', miles=0.8, src='osm',
        legs=[(['Rim Trail', 'Watchman Peak Trail'], [(-122.169308, 42.945575), (-122.175492, 42.943701), (-122.172311, 42.942988)])]),
}
