BOXES = [(-113.84, 48.64, -113.57, 48.77), (-113.76, 48.75, -113.63, 48.84), (-113.39, 48.47, -113.31, 48.52)]
RIVERS = ['McDonald Creek', 'Avalanche Creek', 'Swiftcurrent Creek', 'Wilbur Creek', 'Siyeh Creek', 'Baring Creek', 'Dry Fork']
LAKES = True
ROADS = True

PASS = (-113.718478, 48.695397)
CEDARS = (-113.818680, 48.680560)

TRAILS = {
    'highline': dict(type='oneWay', head='Logan Pass Visitor Center', miles=11.8, legs=[
        (['Highline', 'Garden Wall', 'Granite Park'], [(-113.71813, 48.69665), (-113.80048, 48.75497)])]),
    'hidden-lake': dict(type='outAndBack', head='Logan Pass Visitor Center', miles=1.35, legs=[
        (['Hidden Lake'], [PASS, (-113.7417, 48.68795)])]),
    'avalanche-lake': dict(type='outAndBack', head='Trail of the Cedars (Avalanche shuttle stop)', miles=2.25, legs=[
        (['Trail of the Cedars', 'Avalanche Lake'], [CEDARS, (-113.79032, 48.65963)])]),
    'grinnell-glacier': dict(type='outAndBack', head='Grinnell Glacier Trailhead (Many Glacier)', miles=5.3, legs=[
        ('*', [(-113.6667, 48.797), (-113.72943, 48.76016)])]),
    'trail-of-cedars': dict(type='loop', head='Avalanche (Going-to-the-Sun Road)', miles=0.9, legs=[
        (['Trail of the Cedars'], [CEDARS, (-113.816362, 48.677962), (-113.81423, 48.67648), (-113.815725, 48.679101), CEDARS])]),
    'iceberg-lake': dict(type='outAndBack', head='Iceberg-Ptarmigan Trailhead', miles=4.8, legs=[
        (['Iceberg Lake', 'Ptarmigan', 'Ptarmigan Cutoff', 'Swiftcurrent Pass'], [(-113.6795, 48.7995), (-113.74218, 48.81555)])]),
    'siyeh-pass': dict(type='oneWay', head='Siyeh Bend', miles=10.3, legs=[
        (['Siyeh Bend', 'Piegan Pass', 'Siyeh Pass'], [(-113.66738, 48.70148), (-113.65551, 48.71209), (-113.62656, 48.71677), (-113.59140, 48.67755)])]),
    'running-eagle-falls': dict(type='outAndBack', head='Running Eagle Falls Trailhead (Two Medicine Road)', miles=0.3, legs=[
        (['Running Eagle Falls'], [(-113.34829, 48.49608), (-113.35101, 48.49831)])]),
}
