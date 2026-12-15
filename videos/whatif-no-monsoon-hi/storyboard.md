# Storyboard: Agar Ek Saal Monsoon Na Aaye To Kya Hoga? (whatif-no-monsoon-hi)

```
Title / series:            Agar Ek Saal Monsoon Na Aaye To Kya Hoga? · survive (Hindi channel; no "what if" series exists yet)
Format (9:16 or 16:9):     16:9 long video ("format": "wide", bold look), ~9.5-10 min at speed 0.93, gap 0.45
World (one place?):        India itself: the real satellite map (NASA Blue Marble + India's official outline) is the home shot the
                           story keeps returning to (11 map shots), with section drawings (dam, ground water, field, wind) as close-ups
Protagonist + colour:      the viewer's home: tap, thali, electricity (frame 0 and the payoff); rain = blue, dry = sepia brown
Screen direction:          rain and the monsoon front move south → north (bottom → top); water flows left → right (sea → land, dam → turbine)
Colour language:           hot/dry = sepia + orange; cold/water = blue; danger/shortfall = red; normal = green; hero = yellow
Lens family (FOV):         2D: map = extreme wide, sections = wide, numbers = inserts   Key light: flat 2D   Grade: chapter colours (bold look)
Music mood + arc:          "tension" bed in; build through chapters 3-8; DROP on each rehook line; resolve at the payoff (line 92)
Hook line (frame 0 = ...): line 0 "आपका नल, आपकी थाली, आपकी बिजली..." · frame 0 = India from space, green draining to brown
Payoff line:               lines 92-93 (भूख से पहले प्यास; सबसे पहले टूटेगा आपके घर का नल), in the last 30 %
Loop:                      the last story picture before the CTAs (line 93) is frame 1's dry tap; the CTAs and end card follow
```

Voice plan (known engine issue: "flow": true places in-pass cuts 1.2-1.5 s late in long Hindi passes): no "flow"; every line is
one complete sentence (ends in । or ?), so voice.py speaks each line as its own pass and no cut falls inside a pass. Every sentence
has at least 6 words (Chatterbox rambles on 1-2 word sentences). Numbers and years are written as spoken Hindi words; no acronyms
are spoken (मौसम विभाग, केंद्रीय जल आयोग, भारतीय खाद्य निगम instead of IMD, CWC, FCI).

| # | Line (words) | Shot size | Cam move | Subject (in frame at the word) | Act (what moves) | Label / readout (on word __) | Scale ref | Sound cue (type, on frame) | Music | Purpose | Time budget |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | आपका नल, आपकी थाली, आपकी बिजली, तीनों बारिश पर टिके हैं। | extreme wide | slow push | India from space (real satellite map, official outline): green fades to dry brown, rain stops | rainmap · dry | kicker 'अगर मानसून न आए?' | map scale | whoosh, wind/rain bed | build | hook | 4.7 s |
| 1 | अब सोचिए, किसी साल जून से सितंबर तक, बारिश की एक बूँद भी न गिरे। | close-up | drift + push | a kitchen tap turns, one drop, nothing; bucket empty | tap · dry | on बूँद | - | whoosh, tap squeak | bed | stake | 6.1 s |
| 2 | भारत की साल भर की लगभग तीन चौथाई बारिश, इन्हीं चार महीनों में गिरती है। | wide (aerial) | slow push | stock video: a dried, cracked riverbed from the air (Pixabay 89835, illustration); number 75% on तीन, sub 'साल की बारिश, जून से सितंबर में (मौसम विभाग)' | footage | kicker 'अगर ये चार महीने सूखे रहें?' | - | whoosh, wind bed | bed | context; the dry land on screen by 11 s | 5.9 s |
| 3 | तो सवाल ये है, ऐसे एक साल में भारत कितने दिन टिकेगा, और सबसे पहले क्या टूटेगा? | medium | drift + push | clock spins, days drain 365 → 0 | countdown | label 'एक साल, बिना मानसून' | - | whoosh, pop on word | build | open loop | 6.8 s |
| 4 | और ये सिर्फ़ कल्पना नहीं है, इसी साल मानसून सामान्य से तेरह प्रतिशत कम बरसा। | extreme wide | slow push | 2026 regions tinted (NW 94, Central 97, South 76, E&NE 74 %), meter 100→87 % | rainmap · deficit | none | map scale | whoosh, wind/rain bed | bed | stake | 5.9 s |
| 5 | पूर्व और उत्तर-पूर्व भारत में तो, उन्नीस सौ एक के बाद की सबसे कम बारिश दर्ज हुई। | wide | push | real photo: Brahmaputra river Guwahati (Commons, credited) | photo | label 'पूर्व व उत्तर-पूर्व: 1901 के बाद सबसे कम बारिश' | - | whoosh, room tone | bed | stake | 6.7 s |
| 6 | इस वीडियो में हम एक-एक कड़ी देखेंगे, खेत से बाँध तक, और बोरवेल से आपकी थाली तक। | wide | drift + push | chain खेत → बाँध → बोरवेल → थाली lights link by link | supply | none | - | whoosh, pop on word | bed | context | 6.8 s |
| 7 | और आख़िर में हिसाब लगाएँगे, कि सरकारी गोदाम आपको कितने दिन खिला सकते हैं। | wide (interior) | drift + push | warehouse of sacks, a "?" | godown · teaser | label 'सरकारी गोदाम'; on गोदाम | - | whoosh, thud | DROP | but / rehook | 5.5 s |
| 8 | पूरा साल बिना मानसून, ऐसा रिकॉर्ड में कभी नहीं हुआ। | insert (card) | slide-in + slow push | card: ये एक कल्पना है | card | none | - | whoosh, pop on word | bed | context | 4.0 s |
| 9 | इसलिए आगे का कुछ हिस्सा अनुमान है, पर हर कड़ी असली आँकड़ों पर टिकी है। | insert (pills) | slide-in + slow push | pills: असली आँकड़े: मौसम विभाग, जल आयोग, भूजल बोर्ड, अनुमान: अलग से लिखा | pills | none | - | whoosh, pop on word | bed | context | 5.9 s |
| 10 | आम साल में, मानसून एक जून के आसपास केरल पहुँचता है। | extreme wide | slow push | rain front sweeps from Kerala northward, date counter 1 June → 8 July | rainmap · onset | label 'सामान्य तारीख़ें: केरल 1 जून → पूरा देश 8 जुलाई' | map scale | whoosh, wind/rain bed | bed | context | 4.4 s |
| 11 | गर्मियों में ज़मीन, समंदर से ज़्यादा गरम हो जाती है। | wide (section) | drift + push | sea and land in section; land heats; moist air carries clouds inland, rain falls | wind | on गरम | - | whoosh, wind | bed | context | 4.0 s |
| 12 | तो समंदर की नम हवा, बादल लेकर ज़मीन की ओर खिंच आती है। | wide | pan right | real photo: Arabian Sea Kerala coast (Commons, credited) | photo | label 'समंदर की नम हवा' | - | whoosh, room tone | bed | context | 5.2 s |
| 13 | फिर ये बादल उत्तर की ओर बढ़ते हैं, और आठ जुलाई तक पूरे देश को ढक लेते हैं। | wide | pan left | real photo: Monsoon clouds over Kerala (Commons, credited) | photo | label '8 जुलाई तक पूरा देश' | - | whoosh, room tone | bed | context | 7.1 s |
| 14 | इसी बारिश के भरोसे किसान धान, दालें, कपास और सोयाबीन बोता है। | wide (aerial) | slow push | stock video: a farmer working a paddy field, top-down (Pixabay 231246, illustration) | footage | label 'ख़रीफ़ की बुवाई' | - | whoosh | bed | context | 4.9 s |
| 15 | बाँध भरते हैं, नदियाँ बहती हैं, और ज़मीन के नीचे का पानी फिर से भर जाता है। | wide (section) | static section, slow push | reservoir section, level 25→90 % on its word | dam | label 'बाँध भरता है'; on भरते | - | whoosh, water | bed | context | 6.8 s |
| 16 | अब इसी तस्वीर से, मानसून को पूरी तरह हटा दीजिए। | extreme wide | slow push | the same map: the rains drain out of India | rainmap · drain | on हटा | map scale | whoosh, wind/rain bed | DROP | but / rehook | 4.0 s |
| 17 | एक जून आता है, पर केरल के ऊपर आसमान साफ़ रहता है, और गर्मी टूटती ही नहीं। | wide | tilt up | real photo: Drought cracked earth India (Commons, credited) | photo | kicker 'अनुमान' | - | whoosh, room tone | build | speculation (labelled) | 6.8 s |
| 18 | समंदर की हवा अगर आई भी, तो ख़ाली हाथ आएगी, बिना बादलों के। | wide (section) | drift + push | sea and land in section; land heats; air arrives without clouds | wind | kicker 'अनुमान'; on ख़ाली | - | whoosh, wind | bed | speculation (labelled) | 5.3 s |
| 19 | भारत की लगभग साठ प्रतिशत खेती की ज़मीन, सिर्फ़ बारिश के भरोसे है। | wide | drift + push | field splits 60 % rainfed (cracked) / 40 % canal + borewell | field · split | label 'बारिश के भरोसे'; on साठ | - | whoosh, wind | bed | context | 5.2 s |
| 20 | और यही ज़मीन, देश का लगभग चालीस प्रतिशत अनाज उगाती है। | medium | drift + push | grid of 100 sack icons, 40 light up | people | label 'हर 100 बोरी अनाज में 40'; on चालीस | - | whoosh, pop on word | bed | stake | 4.4 s |
| 21 | बिना मानसून, इस ज़मीन पर जून-जुलाई में बीज ही नहीं पड़ेंगे। | wide | drift + push | cracked field, seed sack unopened, red X on बीज | field · dry | label 'बुवाई नहीं'; on बीज | - | whoosh, wind | bed | context | 4.4 s |
| 22 | और धान, जिसे सबसे ज़्यादा पानी चाहिए, उसकी रोपाई सबसे पहले रुकेगी। | wide | pan right | real photo: Paddy transplanting India (Commons, credited) | photo | label 'धान की रोपाई' | - | whoosh, room tone | build | stake | 4.9 s |
| 23 | मानसून का पानी ही ज़मीन में नमी छोड़ता है, जिस पर सर्दियों में गेहूँ बोया जाता है। | wide (section) | static section, slow push | wheat sprouts on soil moisture left by the rains | well · moisture | label 'नमी → रबी की फ़सल'; on गेहूँ | - | whoosh, drip | bed | context | 6.7 s |
| 24 | यानी हमारा अंदाज़ा है, एक मानसून का न आना, दो फ़सलों पर मार करेगा। | wide | slow push | stock video: ripe paddy in the wind (Pixabay 92372); number '1 मानसून = 2 फ़सलें' on दो, sub 'ख़रीफ़ और रबी (अनुमान)' | footage | kicker 'अनुमान' | - | whoosh, wind bed | build | speculation (labelled) | 5.7 s |
| 25 | क्या ऐसा पहले कभी हुआ है? पूरा नहीं, पर आधा-अधूरा, कई बार। | medium | drift + push | water columns: normal 100, 2026 87, 2009 83, 1918 77, 2002 76, 1877 71, imagined 0 % | ladder | on आधा | - | whoosh, pop on word | DROP | but / rehook | 5.2 s |
| 26 | दो हज़ार दो में मानसून सामान्य से लगभग चौबीस प्रतिशत कम रहा। | close-up | drift + push | dial needle swings to the value | gauge | label '2002: सामान्य बारिश का' | - | whoosh, pop on word | build | stake | 4.6 s |
| 27 | और देश का अनाज एक साल में, इक्कीस करोड़ टन से गिरकर सत्रह करोड़ टन पर आ गया। | insert (chart) | slide-in + slow push | bar chart: 2001–02 21.3 करोड़ टन vs 2002–03 17.4 करोड़ टन | bars | kicker 'भारत का कुल अनाज' | - | whoosh, pop on word | bed | stake | 7.1 s |
| 28 | दो हज़ार नौ में फिर बारिश कम हुई, और चावल की पैदावार लगभग एक करोड़ टन घट गई। | wide (interior) | drift + push | one stack in ten sinks away (rice −1 crore t) | godown · drop | label 'चावल: 9.9 → 8.9 करोड़ टन'; on घट | - | whoosh, thud | bed | context | 7.1 s |
| 29 | ये सब तब हुआ, जब बारिश चौथाई से भी कम घटी थी। | full-frame words | slide-in + slow push | full-colour words: बारिश घटी / चौथाई से / भी कम | punch | none | - | hit | bed | stake | 4.8 s |
| 30 | हमारी कल्पना में, वो पूरी की पूरी ग़ायब है। | extreme wide | slow push | the same map: the rains drain out of India | rainmap · drain | kicker 'कल्पना'; on ग़ायब | map scale | whoosh, wind/rain bed | build | stake | 3.6 s |
| 31 | और खेत सिर्फ़ अनाज नहीं देता, करोड़ों लोगों को काम भी देता है। | wide | push | real photo: Farmers in India field (Commons, credited) | photo | label 'खेत = काम' | - | whoosh, room tone | bed | context | 5.2 s |
| 32 | देश के हर सौ कामगारों में से, चालीस से ज़्यादा खेती से जुड़े हैं। | medium | drift + push | grid of 100 person icons, 43 light up | people | label 'हर 100 कामगारों में 40 से ज़्यादा खेती में'; on चालीस | - | whoosh, pop on word | bed | stake | 5.5 s |
| 33 | बुवाई नहीं, तो निराई नहीं, कटाई नहीं, और मज़दूरी भी नहीं। | wide | drift + push | two farm workers stand idle on cracked soil, wage card ₹0 | field · idle | label 'मज़दूरी: ₹0'; on मज़दूरी | - | whoosh, wind | build | stake | 4.7 s |
| 34 | हमारा अंदाज़ा है, कि गाँवों से लोग काम की तलाश में, शहरों की ओर निकलेंगे। | wide | pan left | real photo: crowded railway station india (stock, illustration) | photo | kicker 'अनुमान' | - | whoosh, room tone | bed | speculation (labelled) | 6.1 s |
| 35 | पर शहर पहुँचकर, वो पानी की उसी लाइन में खड़े होंगे, जो वहाँ भी लंबी हो रही होगी। | wide | drift + push | people fill a roped queue, counter climbs | queue | kicker 'अनुमान' | - | whoosh, pop on word | DROP | but / rehook, speculation (labelled) | 7.2 s |
| 36 | कई बड़े शहरों का पानी, बाँधों और झीलों से आता है, और ये भरते हैं मानसून में। | wide | push | real photo: Bhakra Dam (Commons, credited) | photo | label 'भाखड़ा बाँध' | - | whoosh, room tone | bed | context | 6.8 s |
| 37 | केंद्रीय जल आयोग, देश के एक सौ अठहत्तर बड़े जलाशयों पर हर हफ़्ते नज़र रखता है। | extreme wide | slow push | example big dams pulse as blue dots | rainmap · dams | label '178 बड़े जलाशय (कुछ उदाहरण)'; on जलाशयों | map scale | whoosh, wind/rain bed | bed | context | 6.3 s |
| 38 | इन सब में मिलाकर, लगभग एक सौ पचासी अरब घन मीटर पानी समा सकता है। | wide (section) | static section, slow push | reservoir section, level 95→100 % on its word | dam | label 'क्षमता ≈ 185 अरब घन मीटर'; on पचासी | - | whoosh, water | bed | context | 5.9 s |
| 39 | छब्बीस नवंबर को, कमज़ोर मानसून के बाद, ये सिर्फ़ साठ प्रतिशत भरे थे। | close-up | drift + push | dial needle swings to the value | gauge | label 'जलाशय भरे (26 नवंबर 2026)' | - | whoosh, pop on word | bed | stake | 5.3 s |
| 40 | ये पिछले साल के इसी हफ़्ते से, लगभग बत्तीस प्रतिशत कम है। | wide (aerial) | slow push | stock video: a reservoir far below its banks (Pixabay 78884); number −32% (red) on बत्तीस, sub 'पिछले साल के इसी हफ़्ते से (केंद्रीय जल आयोग)' | footage | none | - | whoosh, wind bed | bed | context | 4.8 s |
| 41 | बिना मानसून वाले साल में, ये पानी अगले जून तक भरेगा ही नहीं, बस घटता जाएगा। | wide (section) | static section, slow push | reservoir section, level 60→12 % on its word, uses: drinking, irrigation, factories | dam | label 'कोई भराई नहीं'; kicker 'अनुमान'; on घटता | - | whoosh, water | DROP | but / rehook, speculation (labelled) | 6.5 s |
| 42 | इसी पानी से पीना है, सिंचाई करनी है, कारख़ाने चलाने हैं, और बिजली भी बनानी है। | insert (pills) | slide-in + slow push | pills: पीना, सिंचाई, कारख़ाने, बिजली | pills | none | - | whoosh, pop on word | bed | context | 6.6 s |
| 43 | तो कटौती किसकी होगी? राष्ट्रीय जल नीति कहती है, पीने का पानी सबसे पहले। | insert (document) | slide-in + slow push | document: राष्ट्रीय जल नीति 2012, stamp 'पीने का पानी पहले' | doc | none | - | whoosh, pop on word | bed | context | 5.9 s |
| 44 | मतलब कटौती बाक़ी कामों में होगी, और उनमें एक है बिजली। | wide (section) | static section, slow push | reservoir section, level 30→18 % on its word, turbine | dam | label 'पनबिजली'; on बिजली | - | whoosh, water | build | stake | 4.4 s |
| 45 | देश की हर दस यूनिट बिजली में से, लगभग एक यूनिट बाँधों के पानी से बनती है। | insert (chart) | slide-in + slow push | bar chart: कुल बिजली ≈1,848 अरब यूनिट vs पानी से (पनबिजली) ≈167 अरब यूनिट | bars | kicker 'बिजली, 2025–26' | - | whoosh, pop on word | bed | context | 6.7 s |
| 46 | कमज़ोर बारिश के बाद, दो हज़ार तेईस-चौबीस में, पनबिजली लगभग सोलह प्रतिशत गिर गई। | close-up | drift + push | dial needle swings to the value | gauge | label 'पनबिजली, 2023–24 (पिछले साल = 100)' | - | whoosh, pop on word | bed | stake | 5.7 s |
| 47 | ये क़रीब चालीस साल की, सबसे बड़ी गिरावट थी। | wide | pan left | real photo: Tehri Dam (Commons, credited) | photo | label 'क़रीब 40 साल की सबसे बड़ी गिरावट' | - | whoosh, room tone | bed | context | 3.6 s |
| 48 | बिना मानसून, ये गिरावट कहीं ज़्यादा बड़ी होगी। | wide | slow push | stock video: a dam over a dry spillway (Pixabay 89838, illustration) | footage | label 'पनबिजली: टरबाइन रुकती है'; kicker 'अनुमान' | - | whoosh, wind bed | build | speculation (labelled) | 3.2 s |
| 49 | और वो भी उन गर्मियों में, जब पंखे, कूलर और एसी सबसे ज़्यादा चलते हैं। | wide | drift + push | night city, one tower lights red (peak demand) | skyline | kicker 'अनुमान' | - | whoosh, pop on word | bed | speculation (labelled) | 6.1 s |
| 50 | ऊपर से किसान सूखे खेतों में, बिजली वाले बोरवेल पंप दिन-रात चलाएँगे। | wide (section) | static section, slow push | borewell pump runs, water rises in the pipe, table sinks | well · pump | label 'बोरवेल पंप: दिन-रात'; kicker 'अनुमान'; on पंप | - | whoosh, drip | bed | speculation (labelled) | 4.8 s |
| 51 | अगर आप किसी गाँव से हैं, तो कमेंट में बताइए, इस साल आपके यहाँ बारिश कैसी रही? | medium (host) | drift + push | host with the comment window / subscribe pill | cta | on कमेंट | - | pop | bed | mid CTA | 6.8 s |
| 52 | अब आती है भारत की सबसे बड़ी बचत, ज़मीन के नीचे का पानी। | wide | tilt up | real photo: Borewell India (Commons, credited) | photo | label 'ज़मीन के नीचे का पानी' | - | whoosh, room tone | DROP | but / rehook | 5.2 s |
| 53 | हर साल ज़मीन में, लगभग साढ़े चार सौ अरब घन मीटर पानी वापस जाता है। | wide (section) | static section, slow push | ground in section: rain soaks down, water table rises | well · recharge | label 'हर साल भराई ≈ 449 अरब घन मीटर'; on वापस | - | whoosh, drip | bed | context | 5.9 s |
| 54 | और इसका सबसे बड़ा हिस्सा, बारिश से आता है। | close-up | slow push | stock video: rain falling on muddy ground, running into the soil (Pixabay 8571) | footage | label 'ज़मीन की भराई: ज़्यादातर बारिश से' | - | whoosh, water bed | bed | context | 3.6 s |
| 55 | और हम हर साल, इसमें से लगभग ढाई सौ अरब घन मीटर वापस खींच लेते हैं। | insert (chart) | slide-in + slow push | bar chart: जमा (भराई) 449 अरब घ.मी. vs निकासी 247 अरब घ.मी. | bars | kicker 'ज़मीन के नीचे का खाता (2025)' | - | whoosh, pop on word | bed | context | 6.3 s |
| 56 | खेतों की सिंचाई का लगभग साठ प्रतिशत, इसी पानी से होता है। | medium | drift + push | grid of 100 drop icons, 62 light up | people | label 'सिंचाई में हर 100 में ≈62 ज़मीन के नीचे से'; on साठ | - | whoosh, pop on word | bed | context | 4.8 s |
| 57 | और गाँवों में पीने के पानी का, लगभग पचासी प्रतिशत भी। | close-up | drift + push | village handpump in section, water flows | tap · handpump | label 'गाँव का पीने का पानी: ≈85%'; on पचासी | - | whoosh, tap squeak | bed | stake | 4.4 s |
| 58 | बिना मानसून, इस खाते में जमा लगभग बंद हो जाएगा, पर निकासी और तेज़ होगी। | wide (section) | static section, slow push | water table drops away from the pipe | well · drop | label 'जलस्तर गिरता है'; kicker 'अनुमान'; on निकासी | - | whoosh, drip | build | speculation (labelled) | 6.1 s |
| 59 | देश के सात सौ तीस ब्लॉक में तो, आज भी भराई से ज़्यादा पानी निकाला जा रहा है। | close-up | slow push | stock video: water pouring out of a pipe (Pixabay 73977, illustration); number 730 on सात, sub 'ब्लॉक जहाँ भराई से ज़्यादा निकासी (6,762 में से)' | footage | none | - | whoosh, gush | bed | context | 7.1 s |
| 60 | ऐसे इलाक़ों में बोरवेल सबसे पहले सूखेंगे, और तब शुरू होगा असली संकट। | close-up | drift + push | borewell in section: water table falls below the pipe, red X | tap · borewell | kicker 'अनुमान'; on सूखेंगे | - | whoosh, tap squeak | build | speculation (labelled) | 5.2 s |
| 61 | ये संकट कैसा दिखता है, चेन्नई ने दो हज़ार उन्नीस में देखा था। | extreme wide | push to city | camera pushes to Chennai, red pin drops | rainmap · pins | label 'चेन्नई, 2019' | map scale | whoosh, wind/rain bed | DROP | but / rehook | 5.2 s |
| 62 | शहर को पानी देने वाली चारों झीलें, लगभग पूरी तरह सूख गई थीं। | medium | static section, slow push | Chennai's four reservoirs drain; "<1%" at the end | tanks | label 'चारों झीलें: 1% से कम (जून 2019)'; on सूख | - | whoosh, pop on word | bed | stake | 5.2 s |
| 63 | तब जोलारपेट्टई से पचास डिब्बों की ट्रेन, हर फेरे में लगभग पच्चीस लाख लीटर पानी लेकर आती थी। | wide | track (train passes) | 50 tank wagons roll across; litres per trip pops | train | label 'जोलारपेट्टई → चेन्नई'; on पच्चीस | - | whoosh, rail clack | bed | context | 7.1 s |
| 64 | उससे तीन साल पहले, महाराष्ट्र के लातूर तक भी, मिरज से पानी की ट्रेन चलानी पड़ी थी। | extreme wide | push + track | Miraj → Latur dashed rail line draws, a wagon travels | rainmap · route | label 'लातूर, 2016' | map scale | whoosh, wind/rain bed | bed | context | 6.8 s |
| 65 | और ये दोनों संकट, बस एक-दो साल की कम बारिश के बाद आए थे। | insert (timeline) | slide-in + slow push | timeline: 2014–15 मराठवाड़ा में सूखा, 2016 लातूर: पानी की ट्रेन, 2018 चेन्नई: कम बारिश, 2019 चेन्नई: पानी की ट्रेन | timeline | none | - | whoosh, pop on word | bed | stake | 5.5 s |
| 66 | हमारी कल्पना में, ऐसा एक शहर में नहीं, एक साथ सैकड़ों शहरों में होगा। | extreme wide | slow push | dozens of city dots turn red one after another | rainmap · cities | kicker 'अनुमान'; on सैकड़ों | map scale | whoosh, wind/rain bed | build | speculation (labelled) | 5.7 s |
| 67 | और आपके घर का नल, टैंकर के इंतज़ार में बदल जाएगा। | wide | push | real photo: water pots lined up at a street tap, India (Commons, McKay Savage, CC BY 2.0) | photo | label 'नल पर बर्तनों की लाइन'; kicker 'अनुमान' | - | whoosh, room tone | build | speculation (labelled) | 4.4 s |
| 68 | अब आपकी थाली। क्या खाना सच में ख़त्म हो जाएगा? | close-up (top view) | drift + push | a steel thali fills dish by dish | thali · full | on थाली | - | whoosh, pop on word | DROP | but / rehook | 4.2 s |
| 69 | दो हज़ार नौ के कमज़ोर मानसून के बाद, दिसंबर तक खाने की महँगाई लगभग बीस प्रतिशत हो गई। | medium | slow push | stock video: a street vendor selling greens, India (Pixabay 275107, illustration); number ≈20% (red) on बीस, sub 'खाने की महँगाई, दिसंबर 2009 (आर्थिक सर्वेक्षण)' | footage | none | - | whoosh | bed | stake | 7.1 s |
| 70 | पर यहाँ एक अच्छी ख़बर भी है, सरकारी अनाज के गोदाम। | wide | push | real photo: Food Corporation of India godown (Commons, credited) | photo | label 'सरकारी गोदाम' | - | whoosh, room tone | bed | context | 4.4 s |
| 71 | एक जुलाई को केंद्र के भंडार में, नौ करोड़ टन से ज़्यादा गेहूँ और चावल था। | wide (interior) | drift + push | stacks fill, counter to 926 lakh t | godown · full | label 'केंद्रीय भंडार, 1 जुलाई 2026'; on नौ | - | whoosh, thud | bed | context | 6.3 s |
| 72 | ये ज़रूरी बफ़र के नियम से, दोगुने से भी ज़्यादा है। | insert (chart) | slide-in + slow push | bar chart: भंडार 926 लाख टन vs ज़रूरी बफ़र (नियम) 411 लाख टन | bars | kicker 'गेहूँ + चावल, 1 जुलाई 2026' | - | whoosh, pop on word | bed | context | 4.4 s |
| 73 | पर ये भंडार, गेहूँ और चावल का है। | insert (pills) | slide-in + slow push | pills: गेहूँ ✓, चावल ✓ | pills | none | - | whoosh, pop on word | bed | context | 3.2 s |
| 74 | हरी सब्ज़ी और फल का, ऐसा कोई बड़ा भंडार नहीं होता। | close-up (top view) | drift + push | "दाम ↑" tags on vegetables and fruit; "भंडार ✓" on rice and roti | thali · prices | kicker 'अनुमान'; on सब्ज़ी | - | whoosh, pop on word | build | speculation (labelled) | 4.4 s |
| 75 | इसलिए हमारा अंदाज़ा है, भूख से पहले, महँगाई आपकी थाली छोटी करेगी। | wide | pan right | real photo: vegetable market india (stock, illustration) | photo | label 'पहले महँगाई'; kicker 'अनुमान' | - | whoosh, room tone | build | speculation (labelled) | 4.9 s |
| 76 | तो क्या भारत ने कभी, सच में इतना सूखा साल देखा है? | medium | drift + push | water columns: normal 100, 2026 87, 2009 83, 1918 77, 2002 76, 1877 71, imagined 0 % | ladder | on सूखा | - | whoosh, pop on word | DROP | but / rehook | 4.8 s |
| 77 | रिकॉर्ड का सबसे सूखा मानसून अठारह सौ सतहत्तर का था, | wide | push | real picture: 'Natives waiting for relief at Bangalore', Illustrated London News 1877 (Commons, public domain) | photo | label '1876–78 का अकाल (उस समय का चित्र)' | - | whoosh, room tone | bed | stake | 4.2 s |
| 78 | जब बारिश लगभग उनतीस प्रतिशत कम हुई। | close-up | drift + push | dial needle swings to the value | gauge | label '1877: सामान्य बारिश का' | - | whoosh, pop on word | bed | stake | 5.3 s |
| 79 | उस अकाल में, विद्वानों के अनुमान से, छप्पन से छियानवे लाख लोगों की जान गई। | wide (aerial) | slow push | stock video: cracked dry mud from the air (Pixabay 89769, illustration); number '56–96 लाख' on छप्पन, sub '1876–78 के अकाल में मौतें (विद्वानों के अनुमान)' | footage | none | - | whoosh, wind bed | build | stake | 6.1 s |
| 80 | उन्नीस सौ अठारह में भी, मानसून बुरी तरह कम रहा। | insert (timeline) | slide-in + slow push | timeline: 1877 −29%, 1918 −23%, 2002 −24%, 2026 −13% | timeline | none | - | whoosh, pop on word | bed | context | 4.0 s |
| 81 | और उसी साल फ़्लू की महामारी ने, भारत में एक करोड़ से ज़्यादा जानें लीं। | insert (number) | slide-in + slow push | big number 1 करोड़+: 1918 का फ़्लू: भारत में मौतें (अनुमान 1.1–1.4 करोड़) | big | on करोड़ | - | hit | build | stake | 5.9 s |
| 82 | तब ना अनाज के सरकारी गोदाम थे, ना ज़मीन से पानी खींचने वाले लाखों बोरवेल। | insert (two cards) | slide-in + slow push | two cards: तब: 1877 / आज | versus | none | - | whoosh, pop on word | bed | context | 5.9 s |
| 83 | भारतीय खाद्य निगम उन्नीस सौ पैंसठ में बना, ताकि देश के पास अनाज का भंडार रहे। | wide (interior) | drift + push | stacks fill | godown · full | label 'भारतीय खाद्य निगम, 1965'; on भंडार | - | whoosh, thud | bed | context | 6.3 s |
| 84 | और आज यही भंडार, बिना मानसून वाले साल में, हमारी सबसे बड़ी ढाल होगा। | wide | push | real photo: Wheat sacks India (Commons, credited) | photo | label 'सबसे बड़ी ढाल' | - | whoosh, room tone | bed | context | 5.7 s |
| 85 | तो अब उस सवाल का जवाब, भारत कितने दिन टिकेगा? | wide (aerial) | slow push | stock video: a river shrunk to sand (Pixabay 128925); words 'कितने दिन?' | footage | none | - | whoosh, wind bed | DROP | but / rehook | 4.0 s |
| 86 | मुफ़्त राशन योजना में, लगभग इक्यासी करोड़ लोगों को हर महीने पाँच किलो अनाज मिलता है। | wide | drift + push | people fill a roped queue, counter climbs | queue | none | - | whoosh, pop on word | bed | context | 6.3 s |
| 87 | हमारे मोटे हिसाब से, ये साल का लगभग पाँच करोड़ टन बनता है। | wide (aerial) | slow push | stock video: wheat being harvested, top-down (Pixabay 232561); number '≈5 करोड़ टन' on पाँच, sub 'एक साल का मुफ़्त राशन (हमारा मोटा हिसाब)' | footage | none | - | whoosh | bed | stake | 5.2 s |
| 88 | और गोदाम में, नौ करोड़ टन से ज़्यादा अनाज है। | insert (chart) | slide-in + slow push | bar chart: एक साल का मुफ़्त राशन ≈4.9 करोड़ टन vs गोदाम में (1 जुलाई) ≈9.3 करोड़ टन | bars | kicker 'हमारा मोटा हिसाब' | - | whoosh, pop on word | bed | context | 4.0 s |
| 89 | यानी अनाज के हिसाब से, मुफ़्त राशन लगभग दो साल चल सकता है। | wide (interior) | drift + push | sacks split into "साल 1" and "साल 2" | godown · years | label '≈2 साल का मुफ़्त राशन'; on दो | - | whoosh, thud | bed | context | 5.2 s |
| 90 | पर पानी का, ऐसा कोई दो साल का भंडार नहीं है। | wide (aerial) | slow push | stock video: a dry lakebed below a dam (Pixabay 89837, illustration) | footage | label 'पानी का भंडार: दो साल का नहीं' | - | whoosh, wind bed | build | stake | 4.4 s |
| 91 | हमारे बाँध हर साल, मानसून से ही भरते हैं। | extreme wide | slow push | example big dams pulse as blue dots then shrink and turn red | rainmap · dams | label 'बाँध: हर साल की भराई'; on मानसून | map scale | whoosh, wind/rain bed | bed | context | 3.6 s |
| 92 | इसलिए इस कल्पना में, भारत भूख से पहले, प्यास से लड़ेगा। | insert (two cards) | slide-in + slow push | two cards: भूख / प्यास | versus | none | - | whoosh, pop on word | resolve | payoff | 4.5 s |
| 93 | और सबसे पहले टूटेगा, आपके घर का नल। | close-up | drift + push | a kitchen tap turns, one drop, nothing; bucket empty | tap · dry | on नल | - | whoosh, tap squeak | build | stake | 3.2 s |
| 94 | इसीलिए छत पर गिरी बारिश की हर बूँद, ज़मीन में वापस भेजना ज़रूरी है। | wide (section) | static section, slow push | roof rain → pipe → recharge pit → aquifer | well · harvest | label 'छत का पानी → ज़मीन में'; on छत | - | whoosh, drip | bed | context | 5.5 s |
| 95 | क्योंकि अगला जून समय पर आएगा, इसकी कोई गारंटी नहीं। | extreme wide | slow push | lush map, rain back; a yellow "?" over Kerala on जून | rainmap · green | on जून | map scale | whoosh, wind/rain bed | bed | context | 4.0 s |
| 96 | आपके शहर में पानी कहाँ से आता है, नदी, बाँध या बोरवेल? कमेंट में बताइए। | insert (pills) | slide-in + slow push | pills: नदी?, बाँध?, बोरवेल? | pills | none | - | whoosh, pop on word | bed | end CTA | 6.4 s |
| 97 | ऐसे ही और सवालों के जवाब के लिए, चैनल को सब्सक्राइब कीजिए। | medium (host) | drift + push | host with the comment window / subscribe pill | cta | on सब्सक्राइब | - | pop | bed | end CTA | 4.8 s |

## Review of the preview (estimated timing, 2026-12-08)

Preview: `review/preview.jpg`, one frame per scene (97) at 75 % of each line on `estimate.py --wps 2.8` timing (567.8 s; engage's
estimate says 605 s, see the report), rendered with `capture.mjs frames` and tiled. Checked against film-grammar §6 (3-5, 9) and §4:

- Every line's picture shows its own claim at its word (map for rain, section drawings for dams/ground water, real photos for named
  places, charts only for sourced figures). Speculative lines carry the "अनुमान" kicker on screen and "हमारा अंदाज़ा"/"कल्पना" in the voice.
- A wide (map or photo) returns after at most 3-4 inserts; no shot kind above 20 % (most used: photo, 13 of 97); 13 real photos
  (11 Commons with credits, 2 stock photos marked "illustration"); 12 scene types built for this video (src/shots.js), used in 47 of the 97 scenes.
- Fixed after the first preview: scene labels collided with the "अनुमान" kicker (labels now drop below it); map labels covered
  Kerala (moved to the top); the ladder's last column sat under the host (moved left and up); invented starting levels on the
  Chennai tanks (now no number until the reported "<1%"); invented monthly points on two line charts (hydro, food inflation)
  replaced by a gauge and a big number of the sourced figure only; the answer countdown showed a meaningless day count (now a
  "कितने दिन?" punch); the ration grid implied a population share we had not sourced (now a queue counting to 81 crore);
  dam use labels sat on the wall (now a row above the water); the kitchen tap was cut by the top of the frame.
- Left for stage 2 (after the real voice): the handpump drawing is crude; the turbine on the dam scenes sits close to the host in
  the corner; the hook map could push in harder in its first 2 s; re-check every "on" word lands on the real voice timing.

## Stage 2 change (2026-12-10, coordinator review of the preview)

Too many flat number cards and dam diagrams: 12 scenes became free stock video (Pixabay via `footage.py search`, cut into
`data/broll/<clip>/` and drawn by this video's `footage` scene; credits in `data/footage.json`) with the sourced number as an
overlay on the picture (lines 2, 14, 24, 40, 48, 54, 59, 69, 78, 84, 86, 89), and line 67 became a real Commons photo (water
pots at a street tap). Line 2 puts the dry land on screen at 11 s (analytics: viewers leave when the intro is only context).
Stock pictures illustrate; no claim rests on them. Pixabay had no Indian tanker or water-queue footage, so line 35 keeps its
drawn queue. With the real voice, old line 77 ran 9.5 s (over the 9 s scene gate), so it was split at its comma into lines
77-78 after the voice (narration.wav unchanged; lines.json, words.json and words.txt re-indexed): one voice pass covers both,
so re-running voice.py would speak them as two passes. Line numbers from 78 on (in the rows above too) moved up by one.

LOCKED: 2026-12-08 preview review/preview.jpg (97 scenes at estimated timing; stage 2 = voice on the Hindi narrator, then words, qa, engage, render)
