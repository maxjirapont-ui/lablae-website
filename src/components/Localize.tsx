"use client";
import {useEffect} from "react";
import {readLanguage} from "./Languages";
import { translatedDescriptions } from "@/lib/menu-translations";
import {dishNames} from "@/lib/dishNames";

const labels:Record<string,string[]> = {
 "มา 2 คนก็จองได้ครับ":["You can book a table for two.","两位也可以订桌。"],
 "ถ้ามา 8 คนขึ้นไป แนะนำให้จองล่วงหน้า":["For groups of 8 or more, please book ahead","8 人及以上建议提前预订，"],
 "มาสองคน สั่งอะไรดี":["What should we order for two?","两个人吃什么好？"],
 "ขันโตกบ้าน 100 ปี มีอะไรบ้าง":["What’s in the house khantoke?","百年木屋双人套餐里有什么？"],
 "แผนที่เที่ยวลับแล":["Map of Laplae sights","拉普莱旅游地图"],
 "เราจะได้เตรียมโต๊ะให้นั่งด้วยกัน":["so we can seat you together.","方便我们安排大家坐在一起。"],
 "หมดเวลารับจองสำหรับวันนี้แล้วครับ":["Online booking has ended for today.","今天的在线预订已截止。"],
 "วันที่เลือกไม่เปิดรับจองออนไลน์ กรุณาเลือกวันอื่นครับ":["Online booking is closed for this date. Please choose another day.","所选日期不开放在线预订，请选择其他日期。"],
 "โต๊ะเต็มทุกรอบที่เปิดรับจองแล้วครับ ลองเลือกวันอื่นได้เลย":["All remaining times are fully booked. Please choose another day.","可预订的时段均已订满，请选择其他日期。"],
 "ที่นั่งไม่พอสำหรับจำนวนคนที่เลือก ลองเปลี่ยนวันหรือโทรสอบถามร้านครับ":["There aren’t enough seats for your group. Please try another date or call us.","当天余位不足，请另选日期或致电餐厅。"],
 "ดูรอบพรุ่งนี้":["Check tomorrow’s times","查看明天的时段"], "กรุณาเลือกวันที่":["Choose a date","请选择日期"],
 "เมนูและราคา":["Menu & prices","菜单和价格"],"ทางมาร้าน":["Directions","到店路线"],
 "ปิด":["Close","关闭"],"เพิ่มเติม · ปิดเมนู":["More · Close menu","更多 · 关闭菜单"],
 "จากรีวิวบน Google Maps":["Google Maps review, translated from Thai","谷歌地图评价，译自泰语"],
 "ป้าชุมกับป้าชิด ลูกสาวของตากับยาย":["Their daughters, Chum and Chid,","外公外婆的两个女儿，琼姨和吉姨，"],
 "ทำกับข้าวที่นี่ พริกแกงก็ตำเองทุกวัน":["cook here and pound curry paste daily.","在这里掌勺。她们每天都亲手捣咖喱酱。"],
 "ลับแล อุตรดิตถ์":["Laplae, Uttaradit","程逸府拉普莱"],
 "ครัวของป้าชุมกับป้าชิด":["In our aunts’ kitchen","琼姨和吉姨的厨房"],
 "กดส่งเพียงครั้งเดียว":["Please send your request once.","请只提交一次，"],
 "แล้วรอเจ้าหน้าที่โทรกลับเพื่อยืนยันโต๊ะครับ":["We’ll call to confirm your table.","我们会致电确认订位。"],
 "ตอนเด็ก ๆ ตากับยายทำกับข้าวให้พวกเรากินแทบทุกวัน":["When we were children, our grandparents cooked for us almost every day.","小时候，外公外婆几乎每天都给我们做饭。"],
 "พอตากับยายไม่อยู่ บ้านก็เงียบลง":["After they passed away, the house fell quiet.","他们去世后，家里就安静了下来。"],
 "พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุน":["We fixed up the house together and opened","我们一起修好了木屋，在楼下开了"],
 "เป็นร้านอาหาร":[" a restaurant underneath it.","这家餐馆。"],
 "ป้าทั้งสองยังทำกับข้าว":["Our aunts still cook","两位姨妈做的菜，"],
 "แบบที่ตากับยายเคยทำให้พวกเรากิน":[" the way our grandparents did for us.","还是小时候外公外婆做给我们吃的味道。"],
 "ลูกค้าที่แวะมากินข้าว":["From our guests","食客留言"],
 "“น้ำพริกหนุ่มอร่อยจริงค่ะ”":["“The green chilli dip is really delicious.”","“青辣椒酱真的很好吃。”"],
 "“สั้นๆครับอร่อย+ราคาดี”":["“In short, tasty and well priced.”","“一句话，好吃又实惠。”"],
 "“พนักงาน บริการดีมาก”":["“The staff provided excellent service.”","“店员的服务特别好。”"],
 "อ่านรีวิวบน Google Maps":["Read reviews on Google Maps","在 Google 地图上查看评价"],
 "ก่อนมาร้าน":["Before your visit","到店前须知"],
 "← ก่อนมาร้าน":["← Before your visit","← 到店前须知"],
 "ลับแล":["Laplae","拉普莱"],
 "เมืองที่เรื่องเล่า":["through ","的故事"],
 "ยังอยู่ในอาหาร":["its food","藏在家常菜里"],
 "พบในรายละเอียดชุด":["In the set description","套餐详情中提到"],
 "ชื่อเมนูที่มีคำว่า":["Dish names containing","菜名包含"],
 "แตะภาพเพื่อขยาย หรือเลือกสถานที่จากรายชื่อด้านล่าง แผนที่นี้ไม่ได้แสดงระยะทางจริง":["Tap the map to enlarge it or choose a place below. The map is not to scale.","点按图片放大，或从下方列表选择景点。示意图未按比例绘制。"],
 "ครั้งก่อนเลือกไว้":["You previously selected","上次选择了"],
 "เลือกจำนวนได้เลยครับ ไม่ต้องกรอกที่อยู่ซ้ำ":["Choose a quantity. We’ll keep the delivery details you entered.","请选择数量，已填写的收货信息会保留。"],
 "ใช้โปร":["Use offer","选择优惠套餐"],
 "ใช้จำนวนเดิม":["Keep","保留原数量"],
 "ก่อนแวะมาที่ร้าน":["Before your visit","到店前须知"],
 "เส้นทางมาร้าน":["Directions","到店路线"],
 "เที่ยวเมืองลับแล":["Explore Laplae","游览拉普莱"],
 "ประวัติเมืองลับแล":["Laplae history","拉普莱历史"],
 "แผนที่และที่เที่ยว":["Map and sights","景点地图"],
 "เรื่องกินและเรื่องน่ารู้":["Food and visitor tips","美食与出行贴士"],
 "มา 8 คนขึ้นไป แนะนำให้จองก่อนครับ ร้านจะโทรกลับเพื่อยืนยันโต๊ะ":["For 8 or more guests, please book ahead. We’ll call to confirm your table.","8 人或以上建议提前预订。我们会致电确认。"],
 "ดูของในชุด":["See what’s included","查看套餐内容"], "ดูเมนูและราคา":["Menu & prices","菜单和价格"],
 "พริกหนุ่ม":["Green chilli dip","青辣椒蘸酱"], "ชุดผัก":["Vegetables","时蔬"],
 "ลาบหมู":["Pork larb","泰北猪肉末拌香料"], "สามชั้นทอด":["Fried pork belly","炸五花肉"],
 "ข้าวเหนียว 2 ที่":["Two portions of sticky rice","两份糯米饭"],
 "ดูรูปป้าทั้งสองคน":["View both portraits","查看两位阿姨的照片"],
 "ดูขันโตก":["See the khantoke","查看双人套餐"], "๑":["1","1"], "๒":["2","2"], "๓":["3","3"], "๔":["4","4"],
 "สารคดี":["Photo essay","影像故事"], "บันทึกจากบ้าน 100 ปี":["Notes from the 100-Year House","百年木屋手记"],
 "บ้านของตาเงิน":["Grandpa Ngern","外公外婆"], "กับยายจัน":[" and Grandma Chan’s House","的家"],
 "อาหารล้านนาผสมสุโขทัย":["Lanna and Sukhothai cooking","在百年木屋楼下"], "ใต้ถุนบ้านไม้ร้อยปี":["beneath our century-old wooden house","品尝兰纳与素可泰的家常菜"],
 "บ้านไม้ของครอบครัวเรา หลังวัดป่ายาง":["Our wooden house behind Wat Pa Yang","芭央寺后面的木屋，我们一家人的家"],
 "หลังวัดป่ายาง ลับแล อุตรดิตถ์":["Behind Wat Pa Yang, Laplae, Uttaradit","程逸府拉普莱，芭央寺后面"],
 "ตอนเด็ก ๆ พวกเรากินข้าวที่ตาเงินกับยายจันทำแทบทุกวัน":["When we were children, Grandpa Ngern and Grandma Chan cooked for us almost every day.","小时候，我们几乎每天都吃外公外婆做的饭。"],
 "พอตากับยายไม่อยู่ บ้านก็เงียบลง พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุนเป็นร้านอาหาร":["After they passed away, the house fell quiet. We repaired it together and opened a restaurant on the ground floor.","外公外婆去世后，家里安静了下来。我们一起修缮了木屋，在楼下开了这家餐馆。"],
 "เตรียมกับข้าวในครัว":["Preparing a meal in our kitchen","在厨房准备饭菜"],
 "ลูกสาวของตากับยาย":["Their daughters","外公外婆的女儿"],
 "ทุกวันนี้ป้าชุมกับป้าชิดเป็นคนทำกับข้าวให้พวกเรากิน ป้าทั้งสองยังตำพริกแกงเองทุกวัน":["Today our aunts Chum and Chid, Ngern and Chan’s daughters, do the cooking. They still pound the curry paste by hand every day.","如今掌勺的是外公外婆的两个女儿，琼姨和吉姨。她们每天都亲手捣咖喱酱。"],
 "อ่านเรื่องครอบครัวเรา":["Read our family story","读读我们家的故事"],
 "กินข้าวด้วยกันที่ใต้ถุนบ้าน":["A shared meal beneath the house","在木屋楼下一起吃饭"],
 "มากันสองคน สั่งขันโตกชุดเดียวก็พอครับ มีแกงฮังเล ไส้อั่ว สามชั้นทอด ลาบหมู แล้วก็ข้าวเหนียวไว้จิ้มกับน้ำพริกหนุ่มและน้ำพริกอ่อง":["One khantoke serves two. Share hang lay curry, sai ua sausage, fried pork belly and pork larb, with sticky rice to dip in green chilli and tomato-pork relishes.","两个人点一份圆盘套餐就够了。有杭莱咖喱、北泰香肠、炸五花肉和猪肉末拌香草，还有糯米饭，可以蘸青辣椒酱和番茄肉末酱吃。"],
 "เราเขียนเรื่องคนในบ้าน วิธีทำกับข้าว และเรื่องเมืองลับแลไว้ให้อ่านกันครับ":["We’ve written about our family, the way we cook and life in Laplae.","这里写着家人的故事、家常菜的做法和拉普莱的日常。"],
 "อ่านเรื่องจากลับแล":["Read the stories","阅读拉普莱的故事"],
 "หน้าบ้าน":["At the door","正门"], "สำรับของบ้าน":["At our table","家里的菜"],
 "สำหรับ 2 คน":["For two","双人份"], "ดูรายละเอียดขันโตก":["Explore the set","查看套餐详情"],
 "พริกย่างบนเตา":["Chillies roasting over coals","炭火上烤的辣椒"],
 "น้ำพริกหนุ่ม น้ำพริกอ่อง ผักกับแคบหมู ลาบหมู ไส้อั่ว สามชั้นทอด แกงฮังเล และข้าวเหนียว 2 ที่":["Green chilli and tomato-pork dips, vegetables, pork crackling, pork larb, sai ua sausage, fried pork belly, hang lay curry and two portions of sticky rice.","青辣椒酱、番茄肉末酱、蔬菜、炸猪皮、凉拌猪肉末、北泰香肠、炸五花肉、杭莱咖喱和两份糯米饭。"],
 "ป้าทั้งสองเป็นลูกสาวของตาเงินกับยายจัน ทุกวันนี้ป้ายังตำพริกแกงเอง ทำกับข้าวแบบที่ตากับยายเคยทำให้พวกเรากิน":["Our aunts Chum and Chid are Grandpa Ngern and Grandma Chan’s daughters. They still pound the curry paste by hand and cook for us the way our grandparents did.","琼姨和吉姨是外公外婆的女儿。她们至今仍亲手捣咖喱酱，像当年外公外婆那样为我们做饭。"],
 "บ้านไม้ร้อยปี":["The century-old house","百年木屋"], "เข้าเดือยไม้":["Timber joinery","木榫结构"],
 "ครอบครัวเรา":["Our family","我们的家人"], "พริกแกงของป้า":["Our aunts’ curry paste","姨妈的咖喱酱"],
 "ใต้ถุนบ้าน":["At the table","木屋下"],"ป้าชุมกับป้าชิด":["Aunt Chum and Aunt Chid","琼姨和吉姨"],
 "โต๊ะอาหารใต้ถุนบ้าน":["Dining beneath the house","木屋楼下的餐桌"],
 "บ้านไม้":["House","木屋"], "ครัวป้า":["Kitchen","厨房"], "ขันโตก":["Khantoke","圆盘餐"],
 "ตัวอย่างหน้าแรก":["Homepage previews","首页预览"],
 "ครัวลำลำลับแล":["The Lum Lum Laplae kitchen","拉普莱的家常厨房"],
 "กับข้าวของ":["Recipes from","家常菜"],
 "ตาเงินยายจัน":["our grandparents","外公外婆的味道"],
 "ป้าชุมกับป้าชิดยังตำพริกแกงเองทุกวัน เหมือนที่ตากับยายเคยทำให้พวกเรากิน":["Aunt Chum and Aunt Chid still pound curry paste by hand every day, just as our grandparents did.","两位姨妈每天亲手捣咖喱酱，和从前外公外婆给我们做饭时一样。"],
 "มากินข้าวใต้ถุนบ้านไม้ของเราที่ลับแลครับ":["Come and eat beneath our family’s wooden house in Laplae.","欢迎到拉普莱，在我们家的木屋下吃顿家常饭。"],
 "รู้จักคนทำครัว ↓":["Meet our cooks ↓","认识掌勺人 ↓"],
 "ดูในชุดว่ามีอะไรบ้าง":["What’s in the set?","看看套餐里有什么"],
 "ไส้อั่วลำลำลับแล":["Lum Lum Laplae Sai Ua · Northern Thai pork sausage","Lum Lum Laplae 泰北香草猪肉肠"],
 "ไส้อั่ว":["Sai ua sausage","泰北香草猪肉肠"],
 "จากครัวลำลำลับแล":["From the Lum Lum Laplae kitchen","来自 Lum Lum Laplae 的厨房"],
 "ไส้อั่วลำลำลับแลในแพ็กซีลสูญญากาศ ขนาด 500 กรัม":["Vacuum-packed sai ua, 500 g","真空包装泰北香草猪肉肠，500 克"],
 "ไส้อั่วลำลำลับแล · 500 กรัม":["Lum Lum Laplae Sai Ua · 500 g","Lum Lum Laplae 泰北香草猪肉肠 · 500 克"],
 "เลือกชุดไส้อั่ว":["Choose a sausage pack","选择香肠套餐"],
 "เลือกไส้อั่วและข้อมูลจัดส่ง":["Order sai ua and enter delivery details","选择香肠并填写配送信息"],
 "อุ่นไส้อั่วที่บ้าน":["Reheating sai ua at home","如何在家加热泰北香肠"],
 "สั่งไส้อั่วส่งถึงบ้าน":["Order sai ua for delivery","订购泰北香肠"],
 "โทรหาร้าน":["Call us","致电餐厅"],"ทักเพจร้าน":["Message us","联系我们"],
 "← บ้าน 100 ปี ลำลำลับแล":["← Lum Lum Laplae","← 百年木屋 Lum Lum Laplae"],
 "รายละเอียดไส้อั่ว":["Sai ua details","泰北香肠详情"],
 "ประกาศสำคัญ":["Notice","公告"],
 "กับข้าวของตาเงินยายจัน ใต้ถุนเรือนไม้ไร้ตะปู":["Grandpa Ngern and Grandma Chan’s cooking, served beneath a wooden house built without nails","在不用铁钉搭建的木屋下，品尝外公外婆传下来的家常菜"],
 "กับข้าวของตาเงินยายจัน":["Grandpa Ngern and Grandma Chan’s cooking,","外公外婆的家常菜，"],
 "ใต้ถุนเรือนไม้ไร้ตะปู":["served beneath a wooden house built without nails","就在不用铁钉搭建的木屋下。"],
 "อาหารพื้นเมืองลับแลดั้งเดิม ล้านนาผสมสุโขทัย พริกแกงทำเองผักสมุนไพรปลูกเองโดยลูกหลานและคนในชุมชน":["Laplae cooking brings together Lanna and Sukhothai flavours. We make our curry pastes by hand and grow vegetables and herbs with our neighbours.","拉普莱家常菜融合兰纳与素可泰风味。我们自制咖喱酱，和邻里一起种植蔬菜与香草。"],
 "ดูเมนูอาหารทั้งหมด":["See the full menu","查看完整菜单"],"รู้จักบ้านและเรื่องเล่าลับแล":["Our house and Laplae stories","老屋与拉普莱的故事"],
 "บ้าน 100 ปี ลำลำลับแลอยู่ในอำเภอลับแล จังหวัดอุตรดิตถ์ เสิร์ฟอาหารล้านนาผสมสุโขทัย ทั้งสำรับขันโตกและกับข้าวของครอบครัว ใต้ถุนบ้านไม้ที่เรายังดูแลกันอยู่":["At Lum Lum Laplae in Uttaradit, we serve khantoke sharing sets and family dishes beneath our century-old wooden house.","我们在程逸府拉普莱县的百年木屋下供应泰北圆盘套餐和家常菜。"],
 "แดชบอร์ดหลังบ้าน":["Staff login","员工登录"],"จองโต๊ะล่วงหน้าได้ที่นี่":["Book a table","预订餐桌"],
 "ดูเมนูอาหาร":["View menu","查看菜单"],"ยินดีต้อนรับสู่บ้าน 100 ปี ลำลำลับแล แนะนำจองโต๊ะและสั่งอาหารล่วงหน้าช่วงวันหยุดครับ":["Please reserve ahead on holidays.","节假日建议提前订位和点菜。"],
 "บ้าน 100 ปี ลำลำลับแล":["Lum Lum Laplae · 100-Year House","百年木屋 · Lum Lum Laplae"],
 "บ้าน 100 ปี":["100-Year House","百年木屋"],"ลำลำลับแล":["Lum Lum Laplae","Lum Lum Laplae"],
 "เมืองลับแล":["Laplae","拉普莱"],"เที่ยวลับแล":["Explore","景点"],"แวะลับแล":["Visit","到访指南"],
 "รู้จักเรา":["Our story","关于我们"],"ตำราลับแลง":["Stories","家乡故事"],"หน้าแรก":["Home","首页"],
 "เมนูอาหาร":["Menu","菜单"],"จองโต๊ะ":["Book","订位"],"โทรจอง":["Call","致电"],
 "นำทาง":["Map","导航"],"สั่งไส้อั่ว":["Shop","网购"],"เพิ่มเติม":["More","更多"],
 "เปิดทุกวัน 10.00 - 20.00 น.":["Open daily 10:00–20:00","每日营业 10:00–20:00"],
 "ยินดีต้อนรับสู่บ้าน 100 ปี ลำลำลับแล เปิดทุกวัน 10.00-20.00 ทุกวันครับ":["Welcome to Lum Lum Laplae · Open daily 10:00–20:00","欢迎光临百年木屋 · 每日营业 10:00–20:00"],
 "คน":["guests","人"],"บาท":["THB","泰铢"],"น.":["",""],"ส่งคำขอจองโต๊ะ":["Request a table","提交订位申请"],
 "วันที่จะมา":["Visit date","到店日期"],"เวลาที่สะดวก":["Arrival time","到店时间"],"ชื่อผู้จอง":["Your name","姓名"],
 "จำนวนคน":["Party size","人数"],"เบอร์โทรศัพท์":["Phone number","电话号码"],"หมายเหตุ":["Notes","备注"],
};
const originals=new WeakMap<Node,{source:string;shown:string}>();
export default function Localize(){
 useEffect(()=>{
  let active=true,version=0;
  const observer=new MutationObserver(records=>{
    for(const r of records){
      if(r.type==="childList")r.addedNodes.forEach(scan);
      else scan(r.target);
    }
  });
  let dict:Record<string,string>={},lang="th";
  function apply(n:Text|Attr){
    const value=n.nodeValue||"";
    const prev=originals.get(n);
    const source=prev?.shown===value?prev.source:value;
    if(!/[ก-๛]/.test(source))return;
    const key=source.trim().replace(/\s+/g," ");
    const packs = /^(\d+) แพ็ก$/.exec(key);
    const guests = /^(\d+) คน$/.exec(key);
    const offer = /^เพิ่มอีก (\d+) แพ็ก จ่ายเพิ่ม ([\d,]+) บาท ส่งฟรี$/.exec(key);
    const shipping = /^รวมค่าส่งแช่แข็ง ([\d,]+) บาทแล้ว$/.exec(key);
    const items = /^(\d+) รายการ$/.exec(key);
    const count = packs || guests;
    const unit = packs ? "pack" : "guest";
    // Keep the full dish description in the list and a shorter name in the category picker and heading.
    const category = lang === "en" && key === "ข้าวพันผัก" && n.parentElement?.closest(".menu-tools option, .menu-section h3");
    const dynamic = lang === "en" && key === "เมนูแนะนำ" && n.parentElement?.closest(".menu-tools option") ? "Our picks"
      : category ? "Khao phan phak · rice rolls"
      : items ? items[1] + (lang === "zh" ? " 项" : items[1] === "1" ? " item" : " items")
      : count ? count[1] + (lang === "zh" ? (packs ? "包" : "人") : " " + unit + (count[1] === "1" ? "" : "s"))
      : offer ? (lang === "zh" ? `加购 ${offer[1]} 包，只需多付 ${offer[2]} 泰铢即可包邮`
        : `Add ${offer[1]} ${offer[1] === "1" ? "pack" : "packs"} for ฿${offer[2]} more and get free delivery.`)
      : shipping ? (lang === "zh" ? "已含冷冻运费 " + shipping[1] + " 泰铢" : "Includes ฿" + shipping[1] + " frozen delivery")
      : undefined;
    const translated=dynamic??dict[key]??key.replace(/(\d[\d,.]*)\s*(บาท|คน|นาที|น\.)/g,(_,num,unit)=>num+" "+(dict[unit]??unit));
    const shown=lang==="th"?source:source.replace(source.trim(),()=>translated);
    originals.set(n,{source,shown});
    if(value!==shown)n.nodeValue=shown;
  }
  function scan(n:Node){
    const el=n instanceof Element?n:n.parentElement;
    if(!el||el.closest('script,style,[translate="no"],[contenteditable]'))return;
    if(n instanceof Text){if(!el.closest("textarea"))apply(n);return}
    for(const attr of ["title","placeholder","aria-label","alt"]){
      const a=el.getAttributeNode(attr);if(a)apply(a);
    }
    n.childNodes.forEach(scan);
  }
  async function change(code:string){
    const v=++version;
    const data=code==="en"?(await import("@/lib/en.json")).default:code==="zh"?(await import("@/lib/zh-CN.json")).default:{};
    if(!active||version!==v)return;
    lang=code;dict={...data};
    if(code!=="th")for(const [key,pair] of Object.entries({...labels,...dishNames,...translatedDescriptions}))dict[key]=pair[code==="en"?0:1];
    document.documentElement.lang=code==="zh"?"zh-Hans":code;
    observer.disconnect();
    scan(document.body);
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["title","placeholder","aria-label","alt"]});
  }
  const handle=(e:Event)=>{void change((e as CustomEvent).detail)};
  const entry=location.pathname.slice(1);
  try{if(entry==="en"||entry==="zh"){
    if(!localStorage.getItem("restaurant-language"))localStorage.setItem("restaurant-language",entry);
  }
  }catch{}
  void change(readLanguage());
  window.addEventListener("restaurant-language",handle);
  return ()=>{active=false;observer.disconnect();window.removeEventListener("restaurant-language",handle);document.documentElement.lang="th"};
 },[]);
 return null;
}
