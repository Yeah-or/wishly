export const examples = [
  ['airpods.jpg','Apple AirPods Max Silver',15580,'https://zint.com.ua/product/navushnyky-apple-airpods-max-silver-mgyj3',true],
  ['instax.jpg','Fujifilm Instax Mini 12',4399,'https://www.pomidor.ua/fotokamera-mgnovennoi-pechati-fujifilm-instax-mini-12-blossom-pink-16806107',false],
  ['nb530.jpg','New Balance 530',6699,'https://newbalance.ua/store/new-balance-530-newbalance-mr530sg-bilij',false],
  ['chance.png','Chanel Chance Eau Tendre',5855,'https://makeup.com.ua/ua/product/12785/',true],
  ['six.jpg','Marshall Emberton III',8999,'https://www.marshall.com.ua/emberton-iii-black-brass',false],
  ['five.png','Stanley Quencher H2.0',1999,'https://www.footshop.ua/uk/insi-aksesuari/354373-stanley-the-quencher-h2o-flowstate-tumbler-1180-ml-rose-quartz-20.html',false],
  ['seven.jpg','Coach Brooklyn 28 Maple',11490,'https://sstories.com.ua/products/coach-brooklyn-shoulder-bag-28-maple',true],
  ['eight.png','LEGO Botanicals 10342',2949,'https://www.bricks.ua/catalog/botanicals/miliy-rozheviy-buket-kvitiv/',false]
].map(([file,title,amount,url,fav],i)=>({id:'sample-'+i,title,price:String(amount),currency:'UAH',url,image:'sample:'+file,fav,done:false,demo:true,created:8-i,description:'',note:''}))

export const images = Object.fromEntries(examples.map(({image}) => [image.slice(7), "./public/products/" + image.slice(7)]))
