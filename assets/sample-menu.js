const sampleDishes = [
  {
    id: 'chicken', category:'wrap', tag:{fr:'INCONTOURNABLE',en:'POPULAR PICK'},
    name:{fr:'Dürüm Poulet',en:'Chicken Dürüm'},
    description:{fr:'Poulet grillé, pain lavash et garnitures fraîches : le classique réconfortant.',en:'Grilled chicken, soft lavash and fresh toppings. An easy favorite.'},
    image:'https://images.unsplash.com/photo-1778168199427-4e839943d20f?auto=format&fit=crop&w=900&q=80', position:'center 54%'
  },
  {
    id:'adana',category:'plate',tag:{fr:'SIGNATURE',en:'SIGNATURE'},
    name:{fr:'Assiette Adana',en:'Adana Grill Plate'},
    description:{fr:'Une inspiration des grillades d’Anatolie, avec un accompagnement coloré.',en:'Inspired by Anatolian grills, served with a colorful selection of sides.'},
    image:'https://images.unsplash.com/photo-1520252729650-ddced2015543?auto=format&fit=crop&w=900&q=80',position:'center 55%'
  },
  {
    id:'mixed',category:'plate',tag:{fr:'À PARTAGER',en:'TO SHARE'},
    name:{fr:'Mix Grill',en:'Mixed Grill'},
    description:{fr:'Un assortiment généreux inspiré du meilleur des grillades.',en:'A generous selection inspired by the best of the grill.'},
    image:'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',position:'center center'
  },
  {
    id:'falafel',category:'veggie',tag:{fr:'VÉGÉTARIEN',en:'VEGETARIAN'},
    name:{fr:'Falafel & Houmous',en:'Falafel & Hummus'},
    description:{fr:'La douceur du houmous, des falafels dorés et une touche de fraîcheur.',en:'Creamy hummus, golden falafel and a refreshingly bright finish.'},
    image:'https://images.unsplash.com/photo-1768812910769-d037b90aee77?auto=format&fit=crop&w=900&q=80',position:'center center'
  },
  {
    id:'sandwich',category:'wrap',tag:{fr:'STREET FOOD',en:'STREET FOOD'},
    name:{fr:'Sandwich Kebab',en:'Kebab Sandwich'},
    description:{fr:'Pain moelleux, saveurs épicées et croquant des légumes frais.',en:'Soft bread, bold spices and fresh crunchy vegetables.'},
    image:'https://images.unsplash.com/photo-1664455248787-bed872761fa2?auto=format&fit=crop&w=900&q=80',position:'center center'
  },
  {
    id:'baklava',category:'sweet',tag:{fr:'TOUCHE SUCRÉE',en:'SWEET FINISH'},
    name:{fr:'Baklava Pistache',en:'Pistachio Baklava'},
    description:{fr:'Feuilleté, doré et délicatement sucré. La fin parfaite d’un bon repas.',en:'Flaky, golden and delicately sweet. A perfect little ending.'},
    image:'https://images.unsplash.com/photo-1761828122856-8703baac8e86?auto=format&fit=crop&w=900&q=80',position:'center center'
  },
];
const samplePrices={chicken:12,adana:21,mixed:25,falafel:14,sandwich:10,baklava:5};
window.DENIZ_SAMPLE_MENU=sampleDishes.map(d=>({...d,price:samplePrices[d.id],available:true,bestSeller:['chicken','adana','mixed'].includes(d.id)}));
