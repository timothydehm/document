// Botanical names of common plants, so a name that was typed brings its other one along. Only filled in where nothing is written yet
const LATIN =
    `red maple:Acer rubrum|sugar maple:Acer saccharum|silver maple:Acer saccharinum|norway maple:Acer platanoides|japanese maple:Acer palmatum|paperbark maple:Acer griseum|box elder:Acer negundo
river birch:Betula nigra|paper birch:Betula papyrifera|american hornbeam:Carpinus caroliniana|european hornbeam:Carpinus betulus|shagbark hickory:Carya ovata|pecan:Carya illinoinensis|northern catalpa:Catalpa speciosa|hackberry:Celtis occidentalis|redbud:Cercis canadensis|eastern redbud:Cercis canadensis
flowering dogwood:Cornus florida|kousa dogwood:Cornus kousa|american beech:Fagus grandifolia|european beech:Fagus sylvatica|white ash:Fraxinus americana|green ash:Fraxinus pennsylvanica|ginkgo:Ginkgo biloba|honeylocust:Gleditsia triacanthos|honey locust:Gleditsia triacanthos|kentucky coffeetree:Gymnocladus dioicus|black walnut:Juglans nigra
eastern red cedar:Juniperus virginiana|sweetgum:Liquidambar styraciflua|tulip tree:Liriodendron tulipifera|tulip poplar:Liriodendron tulipifera|southern magnolia:Magnolia grandiflora|sweetbay magnolia:Magnolia virginiana|black gum:Nyssa sylvatica|black tupelo:Nyssa sylvatica|american hophornbeam:Ostrya virginiana
norway spruce:Picea abies|blue spruce:Picea pungens|white spruce:Picea glauca|white pine:Pinus strobus|eastern white pine:Pinus strobus|austrian pine:Pinus nigra|scots pine:Pinus sylvestris|red pine:Pinus resinosa|loblolly pine:Pinus taeda|sycamore:Platanus occidentalis|american sycamore:Platanus occidentalis|london plane:Platanus × acerifolia
eastern cottonwood:Populus deltoides|quaking aspen:Populus tremuloides|black cherry:Prunus serotina|yoshino cherry:Prunus × yedoensis|callery pear:Pyrus calleryana|white oak:Quercus alba|swamp white oak:Quercus bicolor|scarlet oak:Quercus coccinea|bur oak:Quercus macrocarpa|pin oak:Quercus palustris|willow oak:Quercus phellos|red oak:Quercus rubra|northern red oak:Quercus rubra|black oak:Quercus velutina|live oak:Quercus virginiana
black locust:Robinia pseudoacacia|weeping willow:Salix babylonica|sassafras:Sassafras albidum|bald cypress:Taxodium distichum|american arborvitae:Thuja occidentalis|american linden:Tilia americana|basswood:Tilia americana|littleleaf linden:Tilia cordata|eastern hemlock:Tsuga canadensis|american elm:Ulmus americana|lacebark elm:Ulmus parvifolia|japanese zelkova:Zelkova serrata
crape myrtle:Lagerstroemia indica|tree of heaven:Ailanthus altissima|pawpaw:Asimina triloba|american holly:Ilex opaca|horse chestnut:Aesculus hippocastanum|ohio buckeye:Aesculus glabra|american persimmon:Diospyros virginiana
inkberry:Ilex glabra|winterberry:Ilex verticillata|red osier dogwood:Cornus sericea|oakleaf hydrangea:Hydrangea quercifolia|smooth hydrangea:Hydrangea arborescens|panicle hydrangea:Hydrangea paniculata|virginia sweetspire:Itea virginica|summersweet:Clethra alnifolia|spicebush:Lindera benzoin|witch hazel:Hamamelis virginiana|ninebark:Physocarpus opulifolius|fragrant sumac:Rhus aromatica|staghorn sumac:Rhus typhina
elderberry:Sambucus canadensis|northern bayberry:Morella pensylvanica|buttonbush:Cephalanthus occidentalis|arrowwood viburnum:Viburnum dentatum|blackhaw:Viburnum prunifolium|highbush blueberry:Vaccinium corymbosum|common lilac:Syringa vulgaris|burning bush:Euonymus alatus|common boxwood:Buxus sempervirens
switchgrass:Panicum virgatum|little bluestem:Schizachyrium scoparium|big bluestem:Andropogon gerardii|prairie dropseed:Sporobolus heterolepis|purple coneflower:Echinacea purpurea|butterfly weed:Asclepias tuberosa|swamp milkweed:Asclepias incarnata|common milkweed:Asclepias syriaca|pennsylvania sedge:Carex pensylvanica
christmas fern:Polystichum acrostichoides|ostrich fern:Matteuccia struthiopteris|lady fern:Athyrium filix-femina|bee balm:Monarda didyma|wild bergamot:Monarda fistulosa|wild geranium:Geranium maculatum|english ivy:Hedera helix|new england aster:Symphyotrichum novae-angliae|cardinal flower:Lobelia cardinalis`
      .split(/[|\n]/)
      .map(x => x.trim().split(':')),
  // the whole name, or the end of it: Bloodgood Japanese maple is a Japanese maple
  latinOf = n => {
    n = String(n || '')
      .toLowerCase()
      .trim();
    const l = LATIN.filter(([c]) => n === c || n.endsWith(' ' + c)).sort((a, b) => b[0].length - a[0].length)[0];
    return l ? l[1] : '';
  };
