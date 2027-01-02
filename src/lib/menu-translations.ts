import { dishNames } from "./dishNames";
import { menuDescription } from "./menu-display";

// Match the current Thai text before reusing a translation. A changed recipe
// should appear in the editor's review queue, never show the old ingredients.
export const menuTranslations: Record<number, [string, string, string, string]> = {
  27: ["ต้มยำปลาลับแล","ต้มยำปลานิลแบบลับแล","Laplae-style tom yum with tilapia.","拉普莱风味的罗非鱼冬阴功汤。"],
  55: ["ปลาทอดสมุนไพร","ปลานิลทอดสมุนไพร","Tilapia fried with herbs.","香草炸罗非鱼。"],
  56: ["ปลานึ่งซีอิ๊ว","ปลานิลนึ่งซีอิ๊ว","Tilapia steamed with soy sauce.","豉油清蒸罗非鱼。"],
  57: ["ปลานึ่งน้ำพริกหนุ่ม","ปลานิลนึ่ง กินคู่น้ำพริกหนุ่มกับผักลวก","Steamed tilapia with green chilli dip and blanched vegetables.","清蒸罗非鱼，配青辣椒蘸酱和焯青菜。"],
  80: ["หมูทอดลับแลพริกข่า","สามชั้นทอด 2 เสิร์ฟ กินคู่น้ำจิ้มพริกข่าสูตรของบ้าน","Two portions of fried pork belly with our house galangal and chilli dip.","两份炸五花肉，配自家做的南姜辣椒蘸酱。"],
  82: ["อ่องมันปู","มันปูจากปูที่เกษตรกรในอุตรดิตถ์เลี้ยงแบบออร์แกนิก ปรุงแบบโบราณ รสเข้ม มัน กินกับข้าวเหนียวและผักสด","We use crab roe and fat from organically raised crabs in Uttaradit. Try the rich dip with sticky rice and fresh vegetables.","选用程逸府农户有机养殖的螃蟹，按老做法熬制蟹膏，味道浓郁，适合配糯米饭和鲜蔬。"],
  128: ["ไส้อั่วสมุนไพรย่าง","ไส้อั่วทำเอง เนื้อแน่น หอมเครื่องเทศ ย่างใหม่ทุกจาน","Our own firm, spiced pork sausage, grilled to order.","自家灌的泰北猪肉肠，肉质紧实，香料味浓，现点现烤。"],
  129: ["จิ๊นส้มหมกไข่","หมูส้มหมกไข่ ห่อใบตองย่าง เปรี้ยวกำลังดี","Lightly sour fermented pork and egg, wrapped in banana leaf and grilled.","微酸的发酵猪肉和鸡蛋，用香蕉叶包好烤制。"],
  58: ["ปีกไก่ทอดมะแขว่น","ปีกไก่ทอดกลิ่นมะแขว่น เครื่องเทศเมืองเหนือที่ซ่าปลายลิ้น กินกับข้าวเหนียวร้อน ๆ","Fried chicken wings with the gentle tingle of makhwaen, a northern Thai spice. Try them with hot sticky rice.","炸鸡翅用泰北香料马宽椒调味，舌尖微麻，适合搭配热糯米饭。"],
  127: ["หมูสามชั้นทอดน้ำปลา","สามชั้นหมักน้ำปลา ทอดกรอบ กินกับข้าวเหนียวร้อน ๆ","Crisp pork belly marinated in fish sauce. Try it with hot sticky rice.","鱼露腌制的五花肉炸至酥脆，适合配热糯米饭。"],
  130: ["แอ๊บหมู","หมูสับคลุกสมุนไพร ห่อใบตองย่าง กับข้าวพื้นบ้านแบบเหนือ","Minced pork mixed with herbs and grilled in banana leaves, northern Thai style.","猪肉末拌香草，用香蕉叶包起来烤，是泰北家常菜。"],
  15: ["ข้าวพันผัก","ของกินพื้นเมืองลับแล ป้าชุมทำให้สด ๆ แป้งนุ่ม ไส้ผักแน่น","Aunt Chum makes this Laplae speciality to order, folding soft rice sheets around a generous vegetable filling.","琼姨现做的拉普莱小吃，柔软的米皮里包满蔬菜。"],
  151: ["ข้าวพันผักใส่ไข่","ข้าวพันผักห่อไข่","Vegetable rice rolls wrapped in egg.","用蛋皮包裹的蔬菜米皮卷。"],
  160: ["ข้าวพันไข่ม้วน (2 อัน)","แป้งข้าวพันใส่ไข่ ม้วนเป็นชิ้นยาว จานละ 2 อัน","Two long rolls per plate, made with rice sheets and egg.","米皮加蛋卷成长条，每盘两条。"],
  152: ["ข้าวพันผักไข่ดาว","ข้าวพันผัก วางไข่ดาวไข่แดงเยิ้ม","Vegetable rice rolls topped with a fried egg with a runny yolk.","蔬菜米皮卷配一枚流心煎蛋。"],
  79: ["หมี่พัน","เส้นหมี่ปรุงรส พันด้วยแผ่นแป้งข้าว ของกินพื้นเมืองลับแลคู่กับข้าวพันผัก","Seasoned rice vermicelli rolled in a thin rice sheet. A Laplae favourite alongside khao phan phak.","薄米皮包着调味细米粉，和蔬菜米皮卷一样，都是拉普莱的特色小吃。"],
  10: ["ขนมจีน","เส้นขนมจีนสด","Fresh khanom chin rice noodles.","新鲜泰式米线。"],
  159: ["ข้าวสวย","ข้าวหอมมะลิหุงใหม่","Freshly cooked jasmine rice.","现煮的茉莉香米饭。"],
  18: ["ข้าวเหนียว","ข้าวเหนียวนึ่งร้อน ๆ","Hot steamed sticky rice.","热腾腾的蒸糯米饭。"],
  9: ["กุนเชียง","","",""],
  115: ["ไข่ดาว","","",""],
  118: ["ไข่ลวก","","",""],
  45: ["น้ำพริกหนุ่ม","พริกหนุ่มเผา ตำกับกระเทียม กินคู่แคบหมูกับผักสด","Roasted green chillies pounded with garlic. Try it with pork crackling and fresh vegetables.","烤青辣椒和大蒜一起捣成蘸酱，适合配炸猪皮和鲜蔬。"],
  47: ["น้ำพริกอ่อง","หมูสับผัดมะเขือเทศ เปรี้ยว หวาน เค็ม เผ็ดอ่อน ๆ กินกับผักสด","Minced pork cooked with tomatoes. Tangy, sweet and savoury with a little heat. Try it with fresh vegetables.","猪肉末和番茄炒成的蘸酱，酸甜咸香，微辣，适合蘸鲜蔬。"],
  138: ["จิ๊นนึ่งพริกข่า","หมูนึ่งสมุนไพรจนเปื่อย จิ้มน้ำพริกข่าสูตรโบราณ","Pork steamed with herbs until tender, served with our traditional galangal dip.","猪肉加香草蒸至软嫩，配老方子做的南姜蘸酱。"],
  136: ["น้ำพริกข่า","น้ำพริกข่าสูตรโบราณ หอมสมุนไพร กินคู่จิ๊นนึ่ง","Our traditional galangal and herb dip, often eaten with steamed pork.","按老方子做的南姜香草蘸酱，常配蒸猪肉吃。"],
  44: ["น้ำพริกน้ำปู","ทำจากน้ำปูนา คลุกสมุนไพร เค็ม มัน กลิ่นปูนาชัด","A savoury, rich dip of rice-field crab paste and herbs.","稻田蟹酱拌香草，咸香浓郁，蟹味鲜明。"],
  65: ["ยำขนุนโรยแคบหมู","ยำขนุนสูตรลับแล จากต้นขนุนหน้าบ้าน แบบที่ตายายสอยลงมายำให้หลานกิน","Laplae-style salad made with jackfruit from the tree in front of our house, just as our grandparents made it for us.","用门前树上的菠萝蜜做的拉普莱凉拌菜。小时候，外公外婆常摘下来拌给我们吃。"],
  81: ["หมูยอทอด","หมูยอทอด กรอบนอก นุ่มใน","Fried pork sausage, crisp outside and tender inside.","炸越式猪肉肠，外脆里嫩。"],
  137: ["แคบหมู","แคบหมูทอดใหม่ กินคู่น้ำพริกหนุ่ม","Freshly fried pork crackling, a favourite with green chilli dip.","现炸猪皮，常配青辣椒蘸酱吃。"],
  117: ["ไข่ป่าม","ไข่ปรุงรส ย่างในกระทงใบตอง","Seasoned egg grilled in a little banana-leaf boat.","调好味的鸡蛋倒入香蕉叶折成的小船里烤熟。"],
  134: ["แกงอ่อมเนื้อ","แกงอ่อมแบบที่ตากับยายทำให้กินตอนเด็ก ตุ๋นเตาถ่านข้ามวัน เนื้อนุ่ม หอมสมุนไพร","Our grandparents’ beef stew, slow-cooked over charcoal overnight until tender and fragrant with herbs.","按外公外婆的做法，用炭火慢炖过夜，牛肉软嫩，带着香草香。"],
  131: ["ลาบหมูคั่วสุก","ลาบหมูคั่วด้วยพริกลาบที่ตำเอง หอมมะแขว่น","Pork larb cooked with our hand-pounded spice mix and fragrant makhwaen pepper.","猪肉末加上自家捣制的拉布香料炒熟，带有马宽椒的香味。"],
  135: ["แกงอ่อมหมู/ไก่","แกงอ่อมแบบที่ตากับยายทำให้กินตอนเด็ก เลือกหมูหรือไก่ หอมสมุนไพร","Our grandparents’ herb stew with your choice of pork or chicken.","外公外婆做的香草炖汤，可选猪肉或鸡肉。"],
  104: ["แกงฮังเล","ฮังเลหมูสามชั้น เคี่ยวข้ามคืนจนเปื่อย เครื่องแกงตำเอง รสเหนือผสมสุโขทัย","Pork belly simmered overnight in hand-pounded curry paste, with flavours from northern Thailand and Sukhothai.","用自家捣的咖喱酱慢炖五花肉一整夜，融合泰北与素可泰的风味。"],
  133: ["ยำจิ๊นไก่","ไก่ฉีกต้มยำแบบลับแล รสเผ็ด","Spicy Laplae-style shredded chicken seasoned with tom yum herbs.","拉普莱风味的冬阴功手撕鸡，辣味较重。"],
  132: ["ลาบเนื้อดิบ/สุก","พริกลาบตำเอง เนื้อสดเข้าวันต่อวัน เลือกดิบหรือสุก","Fresh beef delivered daily, seasoned with our hand-pounded spices. Choose raw or cooked.","每天送到的新鲜牛肉，拌自家捣的香料，可选生拌或熟拌。"],
  106: ["แกงแค","แกงผักพื้นบ้านที่เราปลูกเองหลังบ้าน","A curry of local vegetables grown behind our house.","用自家后院种的当地蔬菜煮成的咖喱。"],
  145: ["ตำกุ้งสด","กุ้งสดตำกับน้ำปลาร้าต้มเคี่ยวเองของบ้าน","Fresh prawns tossed with our house-simmered fermented fish sauce.","鲜虾拌自家熬煮的发酵鱼酱。"],
  142: ["ตำข้าวโพดไข่เค็มหมูยอ","ข้าวโพดหวาน ไข่เค็ม หมูยอ","Sweet corn, salted egg and pork sausage.","甜玉米配咸蛋和越式猪肉肠。"],
  140: ["ตำถาดหมูทอด","สามชั้นทอด หมูยอ แคบหมู และขนมจีน · เลือกตำไทย ตำปลาร้า หรือตำปูปลาร้าได้ในราคานี้ · เปลี่ยนเป็นตำมาม่าเพิ่ม 10 บาท รวม 179 บาท หรือตำข้าวโพดไข่เค็มเพิ่ม 49 บาท รวม 218 บาท","Fried pork belly, pork sausage, pork crackling and rice noodles. Choose Thai-style papaya salad, fermented fish dressing, or crab with fermented fish. Swap the salad for instant noodles for THB 10 extra (THB 179 total), or corn and salted egg for THB 49 extra (THB 218 total).","配炸五花肉、越式猪肉肠、炸猪皮和米线。青木瓜沙拉可选泰式、发酵鱼酱或螃蟹配发酵鱼酱。换成凉拌方便面加10泰铢（共179泰铢），换成咸蛋玉米沙拉加49泰铢（共218泰铢）。"],
  35: ["ตำถาดเมือง","ไก่ทอด ไส้อั่ว ไข่ป่าม และหมูยอ · เลือกตำไทย ตำปลาร้า หรือตำปูปลาร้าได้ในราคานี้ · เปลี่ยนเป็นตำมาม่าเพิ่ม 10 บาท รวม 209 บาท หรือตำข้าวโพดไข่เค็มเพิ่ม 49 บาท รวม 248 บาท","Fried chicken, sai ua, banana-leaf grilled egg and pork sausage. Choose Thai-style papaya salad, fermented fish dressing, or crab with fermented fish. Swap the salad for instant noodles for THB 10 extra (THB 209 total), or corn and salted egg for THB 49 extra (THB 248 total).","配炸鸡、泰北香肠、蕉叶烤蛋和越式猪肉肠。青木瓜沙拉可选泰式、发酵鱼酱或螃蟹配发酵鱼酱。换成凉拌方便面加10泰铢（共209泰铢），换成咸蛋玉米沙拉加49泰铢（共248泰铢）。"],
  144: ["ตำปลาร้าหมูยอ","ส้มตำปลาร้า ใส่หมูยอเต็ม ๆ","Papaya salad with fermented fish sauce and plenty of pork sausage.","发酵鱼酱青木瓜沙拉，配足量越式猪肉肠。"],
  37: ["ตำปูปลาร้า","ตำปูกับน้ำปลาร้าต้มเคี่ยวเอง สูตรจากรุ่นทวด หอม นัว","Crab papaya salad with fermented fish sauce simmered to our great-grandparents’ recipe.","螃蟹青木瓜沙拉，拌按曾祖辈的方子熬制的发酵鱼酱。"],
  141: ["ตำปูปลาร้ากากหมู","ตำปูปลาร้า โรยกากหมูเจียวใหม่","Crab and fermented fish papaya salad topped with freshly fried pork crackling.","螃蟹发酵鱼酱青木瓜沙拉，撒上现炸猪油渣。"],
  143: ["ตำมาม่ากรอบ ไทย/ปลาร้า","มาม่ากรอบคลุกน้ำส้มตำ เลือกรสไทยหรือปลาร้า","Crispy instant noodles tossed in som tam dressing. Choose Thai style or fermented fish sauce.","香脆方便面拌青木瓜沙拉汁，可选泰式或发酵鱼酱口味。"],
  39: ["ตำไทย","เปรี้ยวหวานกลมกล่อม โรยถั่วลิสงคั่ว","Sweet and sour papaya salad topped with roasted peanuts.","酸甜的青木瓜沙拉，撒上烤花生。"],
  23: ["จิ้นส้มหมู","หมูส้มแบบเหนือ เปรี้ยวกำลังดี","Northern Thai fermented pork with a mild tang.","泰北发酵猪肉，口味微酸。"],
  46: ["น้ำพริกหนุ่มไข่ลวก","น้ำพริกหนุ่ม กินกับไข่ลวก","Green chilli dip served with a soft-boiled egg.","青辣椒蘸酱配溏心蛋。"],
  149: ["น้ำกระเจี๊ยบพุทราจีน","กระเจี๊ยบต้มพุทราจีน เปรี้ยวหวาน ชุ่มคอ","A sweet and tart drink made by simmering roselle with red dates.","洛神花和红枣一起熬煮，酸甜解渴。"],
  148: ["น้ำเก๊กฮวยหอม","เก๊กฮวยต้มเอง หอมอ่อน ๆ","Lightly fragrant chrysanthemum tea brewed in our kitchen.","自家煮的菊花茶，清香淡雅。"],
  150: ["น้ำโอเลี้ยง","โอเลี้ยงโบราณ เข้ม หวานมัน","Strong, sweet traditional Thai iced coffee.","传统泰式冰咖啡，浓郁香甜。"],
  53: ["บลูฮาวาย","บลูฮาวายโซดาสีฟ้าสดใส เปรี้ยวหวานลงตัว","A bright blue soda with a sweet and tart finish.","蓝色气泡饮，酸甜适口。"],
  73: ["สตรอว์เบอร์รีโซดา","สตรอว์เบอร์รีหวานอมเปรี้ยว ซาบซ่าคลายร้อน","Fizzy strawberry soda with a hint of tartness.","草莓气泡饮，甜中带酸。"],
  76: ["ส้มโซดา","หอมส้ม เปรี้ยวหวานซ่าสดชื่น","Sweet, tangy orange soda.","橙香浓郁，酸甜爽口。"],
  147: ["แดงโซดามะนาว","หวานซ่า หอมมะนาวสดแท้","Sweet red soda with fresh lime.","红糖浆气泡饮，带着鲜青柠香。"],
  146: ["โซดามะนาว","สดชื่น ซาบซ่า ตัดรสเผ็ดได้อย่างลงตัว","Refreshing lime soda to sip between spicy bites.","清爽的青柠苏打水，适合搭配辣菜。"],
  12: ["ขันโตกบ้าน 100 ปี","กับข้าวบ้านครบในสำรับเดียว แบบที่บ้านเรากินกันมา: น้ำพริกอ่อง, พริกหนุ่ม, แคบหมู, ชุดผัก, ลาบหมู, ไส้อั่ว, สามชั้นทอด, แกงฮังเล, ข้าวเหนียว 2 ที่ · มาสองคน ชุดนี้ชุดเดียวพอ","For two. Hang lay pork curry, pork larb, sai ua, fried pork belly, tomato and pork dip, green chilli dip, pork crackling, vegetables and two portions of sticky rice.","双人份。杭莱猪肉咖喱、香料拌猪肉末、泰北香肠、炸五花肉、番茄猪肉蘸酱、青辣椒蘸酱、炸猪皮、蔬菜和两份糯米饭。"],
  125: ["ชุดขันโตก ชุดใหญ่","สำรับใหญ่สำหรับมากันทั้งบ้าน: ฮังเล, แกงอ่อมเนื้อ, สามชั้นพริกข่า, ไก่ทอด, ลาบหมู, ไส้อั่ว 1, แอบหมู 2, จิ๊นส้มหมกไข่, ยำขนุนโรยแคบหมู, พริกหนุ่ม, พริกอ่อง, แคบหมู 2, ชุดผัก 2, ข้าวเหนียว 6 ที่","Hang lay pork curry, beef stew, pork belly with galangal dip, fried chicken, pork larb, one sai ua, two banana-leaf pork parcels, fermented pork with egg, jackfruit salad with crackling, green chilli and tomato-pork dips, two portions each of crackling and vegetables, and six portions of sticky rice.","杭莱猪肉咖喱、炖牛肉、南姜蘸酱五花肉、炸鸡、香料拌猪肉末、泰北香肠一份、蕉叶烤猪肉两份、酸猪肉烤蛋、菠萝蜜拌炸猪皮、青辣椒蘸酱、番茄猪肉蘸酱，另有炸猪皮和蔬菜各两份、糯米饭六份。"],
  126: ["โตกเล็ก","ขันโตกขนาดย่อมสำหรับ 1–2 คน ได้ลองหลายอย่างในถาดเดียว: น้ำพริกอ่อง, พริกหนุ่ม, ชุดผัก, ลาบหมู, ไส้อั่ว, แคบหมู, สามชั้นทอด, ข้าวเหนียว","For one or two. Tomato and pork dip, green chilli dip, vegetables, pork larb, sai ua, pork crackling, fried pork belly and sticky rice.","一至两人份。番茄猪肉蘸酱、青辣椒蘸酱、蔬菜、香料拌猪肉末、泰北香肠、炸猪皮、炸五花肉和糯米饭。"],
};

export function needsTranslation(item: { id: number; name: string; description?: string | null }) {
  const entry = menuTranslations[item.id];
  const name = item.name.trim();
  const source = menuDescription(item.description || "").trim().replace(/\s+/g, " ");
  return !entry || entry[0] !== name || !dishNames[name]?.every(Boolean) ||
    (!!source && (entry[1] !== source || !entry[2] || !entry[3]));
}

export const translatedDescriptions = Object.fromEntries(
  Object.values(menuTranslations).filter(([, source]) => source)
    .map(([, source, en, zh]) => [source, [en, zh]]),
);
