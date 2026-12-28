// Common plants: botanical name, and how tall and wide each grows in a yard or street after a few decades, in feet.
// A name that was typed brings the rest along
const LATIN =
    `red maple:Acer rubrum:50:40|sugar maple:Acer saccharum:60:45|silver maple:Acer saccharinum:65:50|norway maple:Acer platanoides:45:40|japanese maple:Acer palmatum:18:18|paperbark maple:Acer griseum:25:20|box elder:Acer negundo:40:40
river birch:Betula nigra:50:40|paper birch:Betula papyrifera:55:35|american hornbeam:Carpinus caroliniana:28:25|european hornbeam:Carpinus betulus:45:35|shagbark hickory:Carya ovata:75:50|pecan:Carya illinoinensis:80:60|northern catalpa:Catalpa speciosa:55:35|hackberry:Celtis occidentalis:50:50|redbud:Cercis canadensis:25:28|eastern redbud:Cercis canadensis:25:28
flowering dogwood:Cornus florida:25:25|kousa dogwood:Cornus kousa:22:22|american beech:Fagus grandifolia:60:50|european beech:Fagus sylvatica:55:45|white ash:Fraxinus americana:65:55|green ash:Fraxinus pennsylvanica:60:40|ginkgo:Ginkgo biloba:60:35|honeylocust:Gleditsia triacanthos:50:40|honey locust:Gleditsia triacanthos:50:40|kentucky coffeetree:Gymnocladus dioicus:65:45|black walnut:Juglans nigra:75:65
eastern red cedar:Juniperus virginiana:40:15|sweetgum:Liquidambar styraciflua:65:45|tulip tree:Liriodendron tulipifera:80:40|tulip poplar:Liriodendron tulipifera:80:40|southern magnolia:Magnolia grandiflora:60:40|sweetbay magnolia:Magnolia virginiana:20:18|black gum:Nyssa sylvatica:45:25|black tupelo:Nyssa sylvatica:45:25|american hophornbeam:Ostrya virginiana:30:25
norway spruce:Picea abies:50:28|blue spruce:Picea pungens:45:18|white spruce:Picea glauca:45:18|white pine:Pinus strobus:60:30|eastern white pine:Pinus strobus:60:30|austrian pine:Pinus nigra:50:30|scots pine:Pinus sylvestris:45:30|red pine:Pinus resinosa:60:25|loblolly pine:Pinus taeda:70:30|sycamore:Platanus occidentalis:75:60|american sycamore:Platanus occidentalis:75:60|london plane:Platanus × acerifolia:75:60
eastern cottonwood:Populus deltoides:70:50|quaking aspen:Populus tremuloides:40:20|black cherry:Prunus serotina:55:35|yoshino cherry:Prunus × yedoensis:30:30|callery pear:Pyrus calleryana:35:25|white oak:Quercus alba:65:65|swamp white oak:Quercus bicolor:55:50|scarlet oak:Quercus coccinea:60:45|bur oak:Quercus macrocarpa:70:70|pin oak:Quercus palustris:60:45|willow oak:Quercus phellos:55:40|red oak:Quercus rubra:60:60|northern red oak:Quercus rubra:60:60|black oak:Quercus velutina:55:55|live oak:Quercus virginiana:50:80
black locust:Robinia pseudoacacia:40:28|weeping willow:Salix babylonica:40:40|sassafras:Sassafras albidum:40:30|bald cypress:Taxodium distichum:60:30|american arborvitae:Thuja occidentalis:30:12|american linden:Tilia americana:60:40|basswood:Tilia americana:60:40|littleleaf linden:Tilia cordata:55:40|eastern hemlock:Tsuga canadensis:50:30|american elm:Ulmus americana:70:55|lacebark elm:Ulmus parvifolia:45:35|japanese zelkova:Zelkova serrata:60:50
crape myrtle:Lagerstroemia indica:18:15|tree of heaven:Ailanthus altissima:50:40|pawpaw:Asimina triloba:20:18|american holly:Ilex opaca:30:18|horse chestnut:Aesculus hippocastanum:60:45|ohio buckeye:Aesculus glabra:35:35|american persimmon:Diospyros virginiana:45:30
inkberry:Ilex glabra:5:5|winterberry:Ilex verticillata:8:8|red osier dogwood:Cornus sericea:7:8|oakleaf hydrangea:Hydrangea quercifolia:7:7|smooth hydrangea:Hydrangea arborescens:4:4|panicle hydrangea:Hydrangea paniculata:10:8|virginia sweetspire:Itea virginica:4:4|summersweet:Clethra alnifolia:6:5|spicebush:Lindera benzoin:9:9|witch hazel:Hamamelis virginiana:15:15|ninebark:Physocarpus opulifolius:7:6|fragrant sumac:Rhus aromatica:4:8|staghorn sumac:Rhus typhina:18:20
elderberry:Sambucus canadensis:9:9|northern bayberry:Morella pensylvanica:7:7|buttonbush:Cephalanthus occidentalis:8:7|arrowwood viburnum:Viburnum dentatum:8:8|blackhaw:Viburnum prunifolium:14:10|highbush blueberry:Vaccinium corymbosum:8:8|common lilac:Syringa vulgaris:12:10|burning bush:Euonymus alatus:10:10|common boxwood:Buxus sempervirens:6:6
switchgrass:Panicum virgatum:5:3|little bluestem:Schizachyrium scoparium:3:2|big bluestem:Andropogon gerardii:5:2.5|prairie dropseed:Sporobolus heterolepis:2:2.5|purple coneflower:Echinacea purpurea:3:2|butterfly weed:Asclepias tuberosa:2:1.5|swamp milkweed:Asclepias incarnata:4:2.5|common milkweed:Asclepias syriaca:3:1|pennsylvania sedge:Carex pensylvanica:0.75:1
christmas fern:Polystichum acrostichoides:1.5:1.5|ostrich fern:Matteuccia struthiopteris:4:3|lady fern:Athyrium filix-femina:2:2|bee balm:Monarda didyma:3:2.5|wild bergamot:Monarda fistulosa:3:2.5|wild geranium:Geranium maculatum:1.75:1.25|english ivy:Hedera helix:0.75:3|new england aster:Symphyotrichum novae-angliae:4:2.5|cardinal flower:Lobelia cardinalis:3:1.5
serviceberry:Amelanchier canadensis:18:15|allegheny serviceberry:Amelanchier laevis:22:18|pagoda dogwood:Cornus alternifolia:20:25|cornelian cherry:Cornus mas:20:15|red twig dogwood:Cornus sericea:7:8|redtwig dogwood:Cornus sericea:7:8|gray dogwood:Cornus racemosa:12:12|silky dogwood:Cornus amomum:8:8
saucer magnolia:Magnolia × soulangeana:22:22|star magnolia:Magnolia stellata:15:12|cockspur hawthorn:Crataegus crus-galli:25:28|washington hawthorn:Crataegus phaenopyrum:28:25|green hawthorn:Crataegus viridis:30:30`
      .split(/[|\n]/)
      .map(x => x.trim().split(':')),
  /* a tree or shrub known only by its family gets the usual size of one: h, w */
  KINW = [
    [/\b(dogwood|crab ?apple|apple|hawthorn|redbud|pawpaw|serviceberry|plum|peach|magnolia|ironwood)$/, 20, 20],
    [/\b(cherry|pear|mulberry|persimmon)$/, 30, 25],
    [/\b(cedar|arborvitae)$/, 35, 15],
    [/\b(pine|spruce|fir|hemlock|larch)$/, 50, 28],
    [/\b(maple|birch|locust|linden|ash|gum|tupelo|willow|catalpa|hornbeam|sassafras)$/, 45, 35],
    [/\b(oak|elm|beech|hickory|walnut|poplar|cottonwood|tulip|sycamore)$/, 60, 50]
  ],
  // one split off its kind is numbered, and is still that plant
  plantWords = n =>
    String(n || '')
      .toLowerCase()
      .replace(/\s+\d+$/, '')
      .trim(),
  // the whole name, the end of it, or the botanical name: Bloodgood Japanese maple is a Japanese maple
  knownP = n => {
    n = plantWords(n);
    return LATIN.filter(([c, b]) => n === c || n.endsWith(' ' + c) || n === b.toLowerCase()).sort(
      (a, b) => b[0].length - a[0].length
    )[0];
  },
  latinOf = n => (knownP(n) || ['', ''])[1],
  // how big a plant of this name grows, and how far apart that puts them. Nothing when the name says too little
  sizeFor = n => {
    const k = knownP(n),
      g = !k && KINW.find(([r]) => r.test(plantWords(n))),
      [h, w] = k ? [+k[2], +k[3]] : g ? g.slice(1) : [];
    return w
      ? { width_ft: w, height_ft: h, spacing_ft: w > 8 ? Math.round(w * 0.7) : Math.round(w * 1.4) / 2 }
      : null;
  };
