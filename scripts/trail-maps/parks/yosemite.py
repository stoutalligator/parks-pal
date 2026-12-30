BOXES = [(-119.63, 37.69, -119.49, 37.78), (-119.58, 37.74, -119.52, 37.83), (-119.44, 37.83, -119.36, 37.89)]
RIVERS = []
LAKES = True
ROADS = True

HAPPY_ISLES = (-119.557803, 37.732849)
GLACIER_ROAD_TH = (-119.586354, 37.71257)

TRAILS = {
    'mist-trail': dict(type='outAndBack', head='Happy Isles (shuttle stop 16)', miles=1.5, legs=[
        (['John Muir Trail', 'Mist Trail'], [HAPPY_ISLES, (-119.542806, 37.726543)])]),
    'half-dome': dict(type='outAndBack', head='Happy Isles (shuttle stop 16)', miles=7.1, legs=[
        ('*', [HAPPY_ISLES, (-119.542806, 37.726543), (-119.533317, 37.74544)])]),
    'lower-falls': dict(type='loop', head='Lower Yosemite Fall (shuttle stop 6)', miles=1.0, legs=[
        (['Lower Yosemite Fall Trail'], [(-119.5931, 37.7461), (-119.5931, 37.7490), (-119.5953, 37.7503),
                                         (-119.5967, 37.7470), (-119.5931, 37.7461)])]),
    'sentinel-dome': dict(type='outAndBack', head='Sentinel Dome / Taft Point Trailhead', miles=1.1, legs=[
        ('*', [GLACIER_ROAD_TH, (-119.584196, 37.723273)])]),
    'taft-point': dict(type='outAndBack', head='Sentinel Dome / Taft Point Trailhead', miles=1.1, legs=[
        ('*', [GLACIER_ROAD_TH, (-119.60557, 37.71323)])]),
    'four-mile-trail': dict(type='oneWay', head='Four Mile Trailhead', miles=4.8, legs=[
        (['Four Mile Trail'], [(-119.601802, 37.733862), (-119.573729, 37.728845)])]),
    'cathedral-lakes': dict(type='outAndBack', head='Cathedral Lakes Trailhead', miles=3.5, legs=[
        ('*', [(-119.3825, 37.8734), (-119.4226, 37.8462)])]),
    'mirror-lake': dict(type='loop', head='Mirror Lake Trailhead (shuttle stop 17)', miles=5.0, legs=[
        ('*', [(-119.5596, 37.7393), (-119.5500, 37.7490), (-119.5465, 37.7548), (-119.5367, 37.7598),
               (-119.5460, 37.7522), (-119.5545, 37.7427), (-119.5596, 37.7393)])]),
    'north-dome': dict(type='outAndBack', head='Porcupine Creek Trailhead', miles=4.7, legs=[
        ('*', [(-119.545248, 37.80657), (-119.55992, 37.756395)])]),
}
