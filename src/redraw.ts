import { redraw } from './site.ts';

interface Texts {
	/** Menu link and heading of the section on the main page. */
	name: string;
	title: string;
	lead: string;
	/** Under the result in the converter. */
	ask: string;
	/** The service refuses photos of people. */
	people: string;
	/** What it costs. {n} is the number of redraws, {price} the price of all of them. */
	cost: string;
	button: string;
	/** The page behind the link is in English. Empty where that needs no mention. */
	english: string;
	/** Added to the answers about uploads and about the price. */
	uploads: string;
	free: string;
}

/** Everything the converter pages say about the AI redraw, in every language of the site. */
export const redrawTexts: Record<string, Texts> = {
	en: {
		name: 'AI redraw',
		title: 'A photo, a blurry or a noisy picture? AI can redraw it',
		lead: 'Tracing also copies shadows, paper and blur. For such pictures AI first draws the picture again with clean shapes, and then you get the SVG. It works for logos, objects, animals, scenes and illustrations. For this your picture is uploaded to our server. The converter above stays on your device.',
		ask: 'A photo, or still too rough?',
		people: 'Not for photos of people.',
		cost: 'The preview is free. {n} redraws cost {price}.',
		button: 'Redraw it with AI',
		english: '',
		uploads: ' The only exception is the paid AI redraw. It is a separate page and uploads a picture only when you ask for a preview there.',
		free: ' Only the separate AI redraw costs money: {n} redraws for {price}, after a free preview.',
	},
	de: {
		name: 'KI-Neuzeichnung',
		title: 'Foto, unscharfes oder verrauschtes Bild? KI zeichnet es neu',
		lead: 'Beim Vektorisieren werden auch Schatten, Papier und Unschärfe übernommen. Solche Bilder zeichnet die KI zuerst mit klaren Formen neu, und dann bekommst du das SVG. Das geht mit Logos, Gegenständen, Tieren, Szenen und Illustrationen. Dafür wird dein Bild auf unseren Server hochgeladen. Der Konverter oben arbeitet weiter nur auf deinem Gerät.',
		ask: 'Ein Foto oder noch zu grob?',
		people: 'Nicht für Fotos von Menschen.',
		cost: 'Die Vorschau ist kostenlos. {n} Neuzeichnungen kosten {price}.',
		button: 'Mit KI neu zeichnen',
		english: 'Die Seite ist auf Englisch.',
		uploads: ' Die einzige Ausnahme ist die kostenpflichtige KI-Neuzeichnung. Sie hat eine eigene Seite und lädt ein Bild erst hoch, wenn du dort eine Vorschau anforderst.',
		free: ' Nur die separate KI-Neuzeichnung kostet etwas: {n} Stück für {price}, nach einer kostenlosen Vorschau.',
	},
	es: {
		name: 'Redibujar con IA',
		title: '¿Una foto o una imagen borrosa o con ruido? La IA la redibuja',
		lead: 'Al vectorizar también se copian las sombras, el papel y el desenfoque. La IA primero dibuja esas imágenes de nuevo con formas limpias y después obtienes el SVG. Funciona con logos, objetos, animales, escenas e ilustraciones. Para esto tu imagen se sube a nuestro servidor. El conversor de arriba sigue funcionando solo en tu dispositivo.',
		ask: '¿Es una foto o sigue saliendo mal?',
		people: 'No sirve para fotos de personas.',
		cost: 'La vista previa es gratis. {n} redibujos cuestan {price}.',
		button: 'Redibujar con IA',
		english: 'La página está en inglés.',
		uploads: ' La única excepción es el redibujo con IA, que es de pago. Tiene su propia página y solo sube una imagen cuando pides allí una vista previa.',
		free: ' Solo se paga el redibujo con IA, que va aparte: {n} por {price}, después de una vista previa gratis.',
	},
	fr: {
		name: 'Redessin par IA',
		title: 'Une photo, une image floue ou bruitée ? L’IA la redessine',
		lead: 'La vectorisation copie aussi les ombres, le papier et le flou. L’IA redessine d’abord ces images avec des formes nettes, puis vous obtenez le SVG. Cela marche pour les logos, les objets, les animaux, les scènes et les illustrations. Pour cela, votre image est envoyée à notre serveur. Le convertisseur ci-dessus, lui, reste sur votre appareil.',
		ask: 'Une photo, ou un résultat encore trop brut ?',
		people: 'Pas pour les photos de personnes.',
		cost: 'L’aperçu est gratuit. {n} redessins coûtent {price}.',
		button: 'Redessiner avec l’IA',
		english: 'La page est en anglais.',
		uploads: ' Seule exception : le redessin par IA, payant. Il a sa propre page et n’envoie une image que lorsque vous y demandez un aperçu.',
		free: ' Seul le redessin par IA, proposé à part, est payant : {n} pour {price}, après un aperçu gratuit.',
	},
	id: {
		name: 'Gambar ulang AI',
		title: 'Foto, gambar buram, atau berbintik? AI bisa menggambarnya ulang',
		lead: 'Vektorisasi ikut menyalin bayangan, kertas, dan bagian buram. Gambar seperti itu lebih dulu digambar ulang oleh AI dengan bentuk yang bersih, lalu Anda mendapat SVG-nya. Bisa untuk logo, benda, hewan, pemandangan, dan ilustrasi. Untuk ini gambar Anda diunggah ke server kami. Konverter di atas tetap bekerja di perangkat Anda.',
		ask: 'Foto, atau hasilnya masih kasar?',
		people: 'Tidak untuk foto orang.',
		cost: 'Pratinjaunya gratis. {n} kali gambar ulang seharga {price}.',
		button: 'Gambar ulang dengan AI',
		english: 'Halamannya berbahasa Inggris.',
		uploads: ' Satu-satunya pengecualian adalah gambar ulang AI yang berbayar. Fitur ini punya halaman sendiri dan baru mengunggah gambar saat Anda meminta pratinjau di sana.',
		free: ' Hanya gambar ulang AI yang terpisah yang berbayar: {n} kali seharga {price}, setelah pratinjau gratis.',
	},
	it: {
		name: 'Ridisegno con IA',
		title: 'Una foto o un’immagine sfocata o disturbata? L’IA la ridisegna',
		lead: 'La vettorizzazione copia anche ombre, carta e sfocature. L’IA prima ridisegna queste immagini con forme pulite, e poi ottieni l’SVG. Funziona con loghi, oggetti, animali, scene e illustrazioni. Per farlo, l’immagine viene caricata sul nostro server. Il convertitore qui sopra continua a lavorare solo sul tuo dispositivo.',
		ask: 'È una foto o il risultato è ancora impreciso?',
		people: 'Non per foto di persone.',
		cost: 'L’anteprima è gratis. {n} ridisegni costano {price}.',
		button: 'Ridisegna con l’IA',
		english: 'La pagina è in inglese.',
		uploads: ' L’unica eccezione è il ridisegno con IA, a pagamento. Ha una pagina a parte e carica un’immagine solo quando chiedi lì un’anteprima.',
		free: ' Si paga solo il ridisegno con IA, che è a parte: {n} per {price}, dopo un’anteprima gratuita.',
	},
	nl: {
		name: 'AI-hertekening',
		title: 'Een foto, of een wazige of korrelige afbeelding? AI tekent hem opnieuw',
		lead: 'Bij het omzetten komen ook schaduwen, papier en onscherpte mee. Zulke afbeeldingen tekent AI eerst opnieuw met strakke vormen, en daarna krijg je de SVG. Dat werkt voor logo’s, voorwerpen, dieren, scènes en illustraties. Hiervoor wordt je afbeelding naar onze server geüpload. De converter hierboven blijft op je eigen apparaat werken.',
		ask: 'Een foto, of nog te grof?',
		people: 'Niet voor foto’s van mensen.',
		cost: 'Het voorbeeld is gratis. {n} hertekeningen kosten {price}.',
		button: 'Opnieuw tekenen met AI',
		english: 'De pagina is in het Engels.',
		uploads: ' De enige uitzondering is de betaalde AI-hertekening. Die heeft een eigen pagina en uploadt een afbeelding pas als je daar om een voorbeeld vraagt.',
		free: ' Alleen de aparte AI-hertekening kost geld: {n} voor {price}, na een gratis voorbeeld.',
	},
	pl: {
		name: 'Rysowanie z AI',
		title: 'Zdjęcie albo nieostry, zaszumiony obraz? AI narysuje go od nowa',
		lead: 'Wektoryzacja kopiuje też cienie, papier i rozmycie. Takie obrazy AI najpierw rysuje od nowa, z czystymi kształtami, a potem dostajesz SVG. Działa to z logo, przedmiotami, zwierzętami, scenami i ilustracjami. W tym celu obraz jest wysyłany na nasz serwer. Konwerter powyżej nadal działa tylko na Twoim urządzeniu.',
		ask: 'Zdjęcie albo wynik wciąż niedokładny?',
		people: 'Nie działa ze zdjęciami ludzi.',
		cost: 'Podgląd jest darmowy. Pakiet rysunków ({n}) kosztuje {price}.',
		button: 'Narysuj od nowa z AI',
		english: 'Strona jest po angielsku.',
		uploads: ' Jedyny wyjątek to płatne rysowanie z AI. Ma osobną stronę i wysyła obraz dopiero wtedy, gdy poprosisz tam o podgląd.',
		free: ' Płatne jest tylko osobne rysowanie z AI: pakiet rysunków ({n}) za {price}, po darmowym podglądzie.',
	},
	pt: {
		name: 'Redesenho com IA',
		title: 'Uma foto ou uma imagem borrada ou com ruído? A IA redesenha',
		lead: 'A vetorização também copia sombras, papel e desfoque. A IA primeiro desenha essas imagens de novo, com formas limpas, e depois você recebe o SVG. Funciona com logos, objetos, animais, cenas e ilustrações. Para isso, sua imagem é enviada ao nosso servidor. O conversor acima continua funcionando só no seu aparelho.',
		ask: 'É uma foto ou ainda ficou ruim?',
		people: 'Não serve para fotos de pessoas.',
		cost: 'A prévia é grátis. {n} redesenhos custam {price}.',
		button: 'Redesenhar com IA',
		english: 'A página está em inglês.',
		uploads: ' A única exceção é o redesenho com IA, que é pago. Ele tem uma página própria e só envia uma imagem quando você pede uma prévia lá.',
		free: ' Só o redesenho com IA, que fica à parte, é pago: {n} por {price}, depois de uma prévia grátis.',
	},
	tr: {
		name: 'Yapay zekâ ile çizim',
		title: 'Fotoğraf, bulanık ya da kumlu bir görsel mi? Yapay zekâ yeniden çizer',
		lead: 'Vektöre çevirme gölgeleri, kâğıdı ve bulanıklığı da kopyalar. Yapay zekâ böyle görselleri önce temiz şekillerle yeniden çizer, sonra SVG’yi alırsınız. Logolar, nesneler, hayvanlar, sahneler ve çizimler için kullanılabilir. Bunun için görseliniz sunucumuza yüklenir. Yukarıdaki dönüştürücü ise yalnızca cihazınızda çalışır.',
		ask: 'Bir fotoğraf mı, yoksa sonuç hâlâ kaba mı?',
		people: 'İnsan fotoğrafları için değildir.',
		cost: 'Önizleme ücretsizdir. {n} çizimin fiyatı {price}.',
		button: 'Yapay zekâ ile yeniden çiz',
		english: 'Sayfa İngilizcedir.',
		uploads: ' Tek istisna, ücretli olan yapay zekâ ile yeniden çizimdir. Kendi sayfası vardır ve görseli ancak orada önizleme istediğinizde yükler.',
		free: ' Yalnızca ayrı bir hizmet olan yapay zekâ ile yeniden çizim ücretlidir: ücretsiz önizlemeden sonra {n} çizim {price}.',
	},
	vi: {
		name: 'Vẽ lại bằng AI',
		title: 'Ảnh chụp, ảnh mờ hay nhiễu? AI có thể vẽ lại',
		lead: 'Khi chuyển sang vector, bóng đổ, nền giấy và vết mờ cũng bị sao chép theo. Với những ảnh như vậy, AI vẽ lại trước bằng các hình gọn gàng, rồi bạn nhận được SVG. Dùng được cho logo, đồ vật, động vật, cảnh vật và tranh minh họa. Để làm việc này, ảnh của bạn được tải lên máy chủ của chúng tôi. Trình chuyển đổi ở trên vẫn chỉ chạy trên thiết bị của bạn.',
		ask: 'Ảnh chụp, hoặc kết quả vẫn còn thô?',
		people: 'Không dùng cho ảnh chụp người.',
		cost: 'Xem trước miễn phí. {n} lần vẽ lại có giá {price}.',
		button: 'Vẽ lại bằng AI',
		english: 'Trang này bằng tiếng Anh.',
		uploads: ' Ngoại lệ duy nhất là tính năng vẽ lại bằng AI có trả phí. Tính năng này có trang riêng và chỉ tải ảnh lên khi bạn yêu cầu xem trước ở đó.',
		free: ' Chỉ tính năng vẽ lại bằng AI, tách riêng, là có phí: {n} lần với giá {price}, sau khi xem trước miễn phí.',
	},
	ru: {
		name: 'Перерисовка с ИИ',
		title: 'Фото, размытая или шумная картинка? ИИ нарисует её заново',
		lead: 'Обычная конвертация копирует и тени, и бумагу, и размытие. Такие картинки ИИ сначала рисует заново с чистыми формами, а затем вы получаете SVG. Подходит для логотипов, предметов, животных, сцен и иллюстраций. Для этого картинка загружается на наш сервер. Конвертер выше по-прежнему работает только на вашем устройстве.',
		ask: 'Фото или всё ещё грубо?',
		people: 'Не для фотографий людей.',
		cost: 'Предпросмотр бесплатный. Пакет перерисовок ({n} шт.) стоит {price}.',
		button: 'Перерисовать с ИИ',
		english: 'Страница на английском.',
		uploads: ' Единственное исключение: платная перерисовка с ИИ. У неё своя страница, и картинка загружается, только когда вы запросите там предпросмотр.',
		free: ' Платная только отдельная перерисовка с ИИ: {n} шт. за {price}, после бесплатного предпросмотра.',
	},
	ar: {
		name: 'إعادة الرسم بالذكاء الاصطناعي',
		title: 'صورة فوتوغرافية أو صورة ضبابية أو مشوّشة؟ الذكاء الاصطناعي يعيد رسمها',
		lead: 'التحويل العادي ينسخ الظلال والورق والتشويش أيضًا. يعيد الذكاء الاصطناعي رسم مثل هذه الصور أولًا بأشكال نظيفة، ثم تحصل على ملف SVG. يناسب ذلك الشعارات والأشياء والحيوانات والمشاهد والرسوم. ولهذا تُرفع صورتك إلى خادمنا. أما المحوّل أعلاه فيظل يعمل على جهازك فقط.',
		ask: 'صورة فوتوغرافية، أو النتيجة ما زالت خشنة؟',
		people: 'لا يناسب صور الأشخاص.',
		cost: 'المعاينة مجانية. سعر باقة إعادة الرسم ({n}) هو {price}.',
		button: 'أعد رسمها بالذكاء الاصطناعي',
		english: 'الصفحة باللغة الإنجليزية.',
		uploads: ' الاستثناء الوحيد هو إعادة الرسم المدفوعة بالذكاء الاصطناعي. لها صفحة مستقلة، ولا تُرفع الصورة إلا عندما تطلب معاينة هناك.',
		free: ' الخدمة المدفوعة الوحيدة هي إعادة الرسم بالذكاء الاصطناعي، وهي منفصلة: باقة من {n} مقابل {price} بعد معاينة مجانية.',
	},
	hi: {
		name: 'AI से दोबारा बनाएँ',
		title: 'फ़ोटो, धुंधली या दानेदार इमेज है? AI उसे दोबारा बना सकता है',
		lead: 'सामान्य बदलाव में परछाईं, काग़ज़ और धुंधलापन भी आ जाता है। ऐसी इमेज को AI पहले साफ़ आकारों के साथ दोबारा बनाता है, फिर आपको SVG मिलता है। यह लोगो, चीज़ों, जानवरों, दृश्यों और चित्रों के लिए काम करता है। इसके लिए आपकी इमेज हमारे सर्वर पर अपलोड होती है। ऊपर वाला कन्वर्टर अब भी सिर्फ़ आपके डिवाइस पर चलता है।',
		ask: 'फ़ोटो है, या नतीजा अब भी साफ़ नहीं?',
		people: 'लोगों की फ़ोटो के लिए नहीं।',
		cost: 'प्रीव्यू मुफ़्त है। {n} बार बनवाने की क़ीमत {price} है।',
		button: 'AI से दोबारा बनवाएँ',
		english: 'यह पेज अंग्रेज़ी में है।',
		uploads: ' एकमात्र अपवाद AI से दोबारा बनवाने की सशुल्क सुविधा है। उसका अपना पेज है और इमेज तभी अपलोड होती है जब आप वहाँ प्रीव्यू माँगते हैं।',
		free: ' सिर्फ़ AI से दोबारा बनवाने की अलग सुविधा सशुल्क है: मुफ़्त प्रीव्यू के बाद {n} बार के लिए {price}।',
	},
	ja: {
		name: 'AIで描き直し',
		title: '写真や、ぼけた画像、ノイズの多い画像も、AIが描き直します',
		lead: '通常の変換では、影や紙の質感、ぼけもそのまま写ります。そのような画像は、まずAIがすっきりした形で描き直し、そこからSVGを作ります。ロゴ、物、動物、風景、イラストに使えます。このとき画像は当サイトのサーバーにアップロードされます。上のコンバーターは、これまでどおり端末の中だけで動きます。',
		ask: '写真、またはまだ粗い結果ですか？',
		people: '人物の写真には使えません。',
		cost: 'プレビューは無料です。描き直し{n}回分で{price}です。',
		button: 'AIで描き直す',
		english: 'ページは英語です。',
		uploads: '唯一の例外は有料のAI描き直しです。専用のページがあり、そこでプレビューを依頼したときにだけ画像がアップロードされます。',
		free: '有料なのは、別サービスのAI描き直しだけです。無料プレビューのあと、{n}回分で{price}です。',
	},
	ko: {
		name: 'AI로 다시 그리기',
		title: '사진이나 흐리고 노이즈가 많은 이미지인가요? AI가 다시 그려 드립니다',
		lead: '일반 변환은 그림자, 종이 질감, 흐림까지 그대로 옮깁니다. 이런 이미지는 AI가 먼저 깔끔한 형태로 다시 그린 다음 SVG로 만듭니다. 로고, 사물, 동물, 풍경, 일러스트에 사용할 수 있습니다. 이때 이미지가 저희 서버로 업로드됩니다. 위의 변환기는 지금처럼 내 기기에서만 작동합니다.',
		ask: '사진이거나 결과가 아직 거친가요?',
		people: '사람 사진에는 사용할 수 없습니다.',
		cost: '미리보기는 무료입니다. 다시 그리기 {n}회에 {price}입니다.',
		button: 'AI로 다시 그리기',
		english: '페이지는 영어로 되어 있습니다.',
		uploads: ' 유일한 예외는 유료 AI 다시 그리기입니다. 별도 페이지에서 제공되며, 그곳에서 미리보기를 요청할 때만 이미지가 업로드됩니다.',
		free: ' 별도로 제공되는 AI 다시 그리기만 유료입니다. 무료 미리보기 후 {n}회에 {price}입니다.',
	},
	zh: {
		name: 'AI 重绘',
		title: '照片、模糊或有噪点的图片？让 AI 重新绘制',
		lead: '普通转换会把阴影、纸张和模糊也一起复制下来。遇到这样的图片，AI 会先用干净的形状重新绘制，再为你生成 SVG。适用于标志、物品、动物、场景和插画。为此，你的图片会上传到我们的服务器。上方的转换器仍然只在你的设备上运行。',
		ask: '照片，或效果仍然粗糙？',
		people: '不适用于人物照片。',
		cost: '预览免费。{n} 次重绘售价 {price}。',
		button: '用 AI 重新绘制',
		english: '该页面为英文。',
		uploads: '唯一的例外是付费的 AI 重绘。它有单独的页面，只有当你在那里请求预览时才会上传图片。',
		free: '只有单独的 AI 重绘需要付费：免费预览后，{n} 次售价 {price}。',
	},
};

/** The marks keep the dollar sign in front of the number in Arabic text. */
const price = `\u2066${redraw.price}\u2069`;
const fill = (text: string) => text.replace('{n}', String(redraw.credits)).replace('{price}', price);

/** The texts of one language with the price filled in. */
export function offerTexts(lang: string): Texts {
	const t = redrawTexts[lang] ?? redrawTexts.en;
	return { ...t, cost: fill(t.cost), free: fill(t.free) };
}
