# type, trailhead, miles = published miles from trailhead to turnaround (or whole loop / one way).
# legs = (USGS trail names, waypoints as (lng, lat)) joined end to end.
BBOX = (-113.25, 37.13, -112.85, 37.52)
RIVERS = ['North Fork Virgin River', 'La Verkin Creek', 'Pine Creek', 'Virgin River', 'Timber Creek']
CLIP = False
# OpenStreetMap has the whole Watchman walk from the visitor center.
OSM = True

GROTTO = (-112.9513, 37.2592)
GROTTO_STOP = 'The Grotto (shuttle stop 6)'
SINAWAVA = 'Temple of Sinawava (shuttle stop 9)'
RIVERSIDE = (['Riverside Walk'], [(-112.9477, 37.2852), (-112.9481, 37.2968)])
EMERALD = ['Kayenta Trail', 'Upper Kayenta Trail', 'Lower Kayenta Trail', 'Upper Emerald Pools Trail', 'Middle Emerald Pools Trail',
           'Lower Emerald Pools Trail', 'Grotto Trail', 'Access to Grotto Trail', 'Footbridge Trail', 'West Rim Trail', 'Connector Trail']

TRAILS = {
    # The paved walk, then up the river until 4.7 miles.
    'narrows': dict(type='outAndBack', head=SINAWAVA, miles=4.7, climb=334, legs=[RIVERSIDE],
                    extend=((-112.9481, 37.2968), (-112.9430, 37.3420))),
    'angels-landing': dict(type='outAndBack', head=GROTTO_STOP, miles=2.7, legs=[
        (['West Rim Trail', 'Angels Landing Trail', 'Footbridge Trail', 'Access to Grotto Trail', 'Grotto Trail'], [GROTTO, (-112.9479, 37.2693)])]),
    # Down the lower trail, over the river on the lodge footbridge, back up the Grotto Trail.
    'emerald-pools': dict(type='loop', head=GROTTO_STOP, miles=3.0, legs=[
        (EMERALD + ['Bridge', 'Pathways'], [GROTTO, (-112.9602, 37.2572), (-112.9628, 37.2576), (-112.9662, 37.2574), (-112.9628, 37.2576),
                                            (-112.959251, 37.251104), (-112.955901, 37.25201), GROTTO])]),
    'riverside-walk': dict(type='outAndBack', head=SINAWAVA, miles=1.1, legs=[RIVERSIDE]),
    'canyon-overlook': dict(type='outAndBack', head='East side of the Zion Tunnel', miles=0.5, legs=[
        (['Canyon Overlook Trail'], [(-112.9406, 37.2135), (-112.9460, 37.2132)])]),
    'west-rim': dict(type='oneWay', head=GROTTO_STOP, miles=14.2, legs=[
        (['West Rim Trail', 'Footbridge Trail', 'Access to Grotto Trail'], [GROTTO, (-113.0188, 37.3790)])]),
    'observation-point': dict(type='outAndBack', head='East Mesa Trailhead', miles=3.4, legs=[
        (['East Mesa Trail', 'Observation Point Trail'], [(-112.9013, 37.2963), (-112.9403, 37.2782)])]),
    # From the visitor center out to the overlook, counterclockwise round the top loop, and back.
    'watchman-trail': dict(type='loop', head='Zion Canyon Visitor Center', miles=3.3, src='osm',
        legs=[(['Watchman Trail', 'Virgin River Nature Trail', ''], [(-112.986934, 37.200969), (-112.986093, 37.201308), (-112.976482, 37.199492), (-112.978289, 37.200094),
                      (-112.976178, 37.198652), (-112.976482, 37.199492), (-112.986093, 37.201308), (-112.986934, 37.200969)])]),
    'kolob-arch': dict(type='outAndBack', head='Lee Pass Trailhead', miles=7.0, legs=[
        (['La Verkin Creek Trail', 'Kolob Arch Trail'], [(-113.1913, 37.4521), (-113.1524, 37.4229)])]),
}
