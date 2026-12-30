BOXES = [(-105.69, 40.23, -105.54, 40.33), (-105.56, 40.37, -105.45, 40.43), (-105.72, 40.35, -105.60, 40.41)]
RIVERS = []
LAKES = True
ROADS = True

BEAR = (-105.6460, 40.3119)
GORGE = (-105.640329, 40.310387)
LONGS = (-105.5568, 40.2722)
FALLS = (-105.6382, 40.3040)

TRAILS = {
    'dream-lake': dict(type='outAndBack', head='Bear Lake Trailhead', miles=1.1, legs=[
        ('*', [BEAR, (-105.6561, 40.3098)])]),
    'emerald-lake': dict(type='outAndBack', head='Bear Lake Trailhead', miles=1.7, legs=[
        ('*', [BEAR, (-105.6561, 40.3098), (-105.6667, 40.3098)])]),
    'alberta-falls': dict(type='outAndBack', head='Glacier Gorge Trailhead', miles=0.8, legs=[
        ('*', [GORGE, FALLS])]),
    'sky-pond': dict(type='outAndBack', head='Glacier Gorge Trailhead', miles=4.2, legs=[
        ('*', [GORGE, FALLS, (-105.6678, 40.2796)])]),
    'chasm-lake': dict(type='outAndBack', head='Longs Peak Trailhead', miles=4.2, legs=[
        ('*', [LONGS, (-105.6030, 40.2585)])]),
    'gem-lake': dict(type='outAndBack', head='Lumpy Ridge (Gem Lake) Trailhead', miles=1.7, legs=[
        (['Lower Gem Lake Trail', 'Upper Gem Lake Trail'], [(-105.5128, 40.3967), (-105.5038, 40.4110)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'ROMO'
OSM = True
TRAILS.update({
    'bear-lake': dict(type='loop', head='Bear Lake Trailhead', miles=0.8,
        legs=[(['Bear Lake Loop Trail'], [(-105.645702, 40.311992), (-105.646848, 40.313499), (-105.649106, 40.313903), (-105.649798, 40.31262), (-105.647113, 40.312122), (-105.645702, 40.311992)])]),
    'ute-trail': dict(type='oneWay', head='Ute Crossing (Trail Ridge Road)', miles=6.1,
        legs=[(['Ute Trail East', 'Beaver Meadows / Moraine Park Complex Trail'], [(-105.69533, 40.393324), (-105.631259, 40.360272), (-105.6175, 40.3689), (-105.6137, 40.373)])]),
    'longs-peak': dict(type='outAndBack', head='Longs Peak Ranger Station', miles=7.25, src='osm',
        legs=[(['usgs:Longs Peak Ranger Station - Jims Grove Trail', 'East Longs Peak Trail', 'Longs Peak Trail (The Boulderfield)', 'Longs Peak Trail (The Ledges)', 'Longs Peak Trail (The Narrows)', 'Longs Peak Trail (The Trough)', 'Longs Peak Trail (The Homestretch)'], [(-105.556799, 40.272182), (-105.558545, 40.272475), (-105.560601, 40.273895), (-105.563136, 40.274674), (-105.565303, 40.274979), (-105.566268, 40.272992), (-105.567331, 40.271486), (-105.5682, 40.273009), (-105.570708, 40.273123), (-105.57338, 40.273741), (-105.575968, 40.274552), (-105.577947, 40.27415), (-105.579112, 40.275212), (-105.580061, 40.273397), (-105.578705, 40.271646), (-105.579297, 40.270423), (-105.582066, 40.270616), (-105.584318, 40.270416), (-105.585176, 40.268916), (-105.587768, 40.268092), (-105.590359, 40.267813), (-105.592637, 40.2673), (-105.592773, 40.265897), (-105.595325, 40.266542), (-105.598295, 40.267046), (-105.600217, 40.268456), (-105.601891, 40.270218), (-105.603401, 40.271744), (-105.604151, 40.273956), (-105.605867, 40.273392), (-105.60848, 40.27371), (-105.608974, 40.27262), (-105.608464, 40.271727), (-105.611252, 40.271346), (-105.61027, 40.269993), (-105.611397, 40.268391), (-105.612662, 40.266749), (-105.614236, 40.265015), (-105.615932, 40.263255), (-105.617992, 40.261945), (-105.620476, 40.260675), (-105.620146, 40.258795), (-105.620397, 40.256621), (-105.618726, 40.255043), (-105.616516, 40.253901), (-105.615215, 40.254846)])]),
})
