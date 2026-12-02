#!/usr/bin/env python3
"""EV3 점검 (Pybricks v4.1 USB 시리얼 · 블루투스 시리얼 · v4 컬러센서 · 화면 글꼴) 글 — 7개 언어.   python3 tools/ev3usb_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:transport\.usbOld|transport\.btc|err\.btcOpen|err\.btcNotPybricks|msg\.btcPair|msg\.usbEmpty|err\.noSerial|help\.fw\.ev3\.body|b\.rm_color_is\.tip|b\.rm_display_text\.tip|warn\.ascii)"
LINK = '<a href="https://code.pybricks.com" target="_blank" rel="noopener">code.pybricks.com</a>'

TEXT = {
'ko': {
 'transport.btc': '블루투스 (페어링)',
 'err.btcOpen': '블루투스 연결을 열 수 없습니다. EV3 가 켜져 있고 가까이 있는지, 다른 프로그램(Pybricks Code 등)이나 다른 컴퓨터가 연결 중이 아닌지 확인하세요. 계속 안 되면 컴퓨터 블루투스 설정에서 EV3 를 지우고 EV3 메뉴 → 설정 → Add new computer 로 다시 페어링하세요.',
 'err.btcNotPybricks': '고른 포트는 EV3 의 Pybricks 연결이 아닙니다 (윈도우가 블루투스용으로 만든 COM 포트는 열리지 않습니다). 목록에서 EV3 이름(Pybricks)을 고르세요. 목록에 없으면 컴퓨터 블루투스 설정에서 EV3 를 지우고 EV3 메뉴 → 설정 → Add new computer 로 다시 페어링하세요.',
 'msg.btcPair': '목록에 EV3 가 없으면: ① EV3 메뉴 → 설정 → Add new computer 로 페어링했는지 확인. ② 예전 펌웨어 때 페어링한 적이 있으면 컴퓨터 블루투스 설정에서 EV3 를 제거하고 다시 페어링 (윈도우 장치 관리자에서 「기타 장치 → Pybricks」로 보여야 함). ③ Shift 를 누른 채 「허브 연결」을 누르면 모든 시리얼 포트를 보여 줍니다.',
 'msg.usbEmpty': '목록에 허브가 없으면: USB 케이블과 허브 전원을 확인하세요. EV3 펌웨어가 4.0 이면 연결 방식 「USB (펌웨어 4.0)」을 쓰세요. Shift 를 누른 채 「허브 연결」을 누르면 모든 시리얼 포트를 보여 줍니다.',
 'transport.usbOld': 'USB (펌웨어 4.0)',
 'err.noSerial': '이 브라우저는 Web Serial 을 지원하지 않습니다. 컴퓨터의 크롬이나 엣지를 사용하세요.',
 'help.fw.ev3.body': f'<ol><li>{LINK} → 설정(⚙) → <b>Pybricks 펌웨어 설치</b> → EV3.</li><li>EV3 전원이 꺼진 상태에서 <b>오른쪽 버튼</b>을 누른 채 <b>가운데 버튼</b>을 누르면 화면에 “Updating…”이 나옵니다 (펌웨어 업데이트 모드).</li><li>USB 케이블로 연결하고 안내에 따라 설치합니다. ev3dev SD 카드가 꽂혀 있으면 빼 두세요.</li><li>이 에디터에서 EV3 는 <b>USB</b>로 연결합니다. 연결 목록에 EV3 가 보이지 않으면 연결 방식을 <b>USB (펌웨어 4.0)</b>로 바꿔 보세요 (펌웨어 4.1 부터 USB 연결 방식이 바뀌었습니다).</li><li><b>블루투스로 연결하려면</b> (펌웨어 4.1 이상, 컴퓨터의 크롬·엣지): ① EV3 메뉴에서 오른쪽 설정 탭 → <b>Add new computer</b> (화면에 “Connect with the Bluetooth menu on your computer”). ② 컴퓨터의 블루투스 설정 → 기기 추가 → EV3 이름(예: robot) 선택. ③ EV3 화면에 “Saved! Now connect…”가 나오면 이 에디터에서 연결 방식 <b>블루투스 (페어링)</b> → 허브 연결 → 목록에서 EV3 선택. 페어링은 처음 한 번만 하면 됩니다.</li></ol>',
 'b.rm_color_is.tip': '빨강·노랑·초록·파랑·흰색·없음 말고 다른 색(검정·갈색 등)을 고르면, 그 색도 알아보도록 센서 설정이 자동으로 더해집니다. 비슷한 색은 조명에 따라 바뀌어 읽힐 수 있으니 실제 물체로 먼저 확인하세요. EV3 는 검정·파랑·초록·노랑·빨강·흰색·갈색 중에서 고릅니다. 한 센서로 구별할 수 있는 색은 「없음」을 빼고 7가지까지입니다 (펌웨어 한도).',
 'b.rm_display_text.tip': '허브 화면 글꼴에는 영어·숫자·기호만 있어 한글은 나오지 않습니다. 한글은 「출력하기」로 터미널에 보이세요.',
 'warn.ascii': '허브 화면에는 영어·숫자·기호만 나옵니다. 한글 같은 글자는 보이지 않습니다.',
},
'en': {
 'transport.btc': 'Bluetooth (paired)',
 'err.btcOpen': "Could not open the Bluetooth connection. Check that the EV3 is on and nearby, and that no other app (such as Pybricks Code) or computer is connected to it. If it keeps failing, remove the EV3 in the computer's Bluetooth settings and pair again via EV3 menu → Settings → Add new computer.",
 'err.btcNotPybricks': "The chosen port is not the EV3's Pybricks connection (COM ports that Windows creates for Bluetooth cannot be opened). Choose the EV3 name (Pybricks) in the list. If it is not listed, remove the EV3 in the computer's Bluetooth settings and pair again via EV3 menu → Settings → Add new computer.",
 'msg.btcPair': "If the EV3 is not listed: ① check it was paired via EV3 menu → Settings → Add new computer. ② If it was paired before with older firmware, remove it in the computer's Bluetooth settings and pair again (in Windows Device Manager it should appear as “Other devices → Pybricks”). ③ Hold Shift and click “Connect” to list every serial port.",
 'msg.usbEmpty': 'If the hub is not listed: check the USB cable and that the hub is on. With EV3 firmware 4.0, use “USB (firmware 4.0)”. Hold Shift and click “Connect” to list every serial port.',
 'transport.usbOld': 'USB (firmware 4.0)',
 'err.noSerial': 'This browser does not support Web Serial. Use Chrome or Edge on a computer.',
 'help.fw.ev3.body': f'<ol><li>{LINK} → Settings (⚙) → <b>Install Pybricks Firmware</b> → EV3.</li><li>With the EV3 off, hold the <b>right button</b> and press the <b>center button</b>. The screen shows “Updating…” (firmware update mode).</li><li>Connect the USB cable and follow the steps. Remove any ev3dev SD card first.</li><li>In this editor, EV3 connects by <b>USB</b>. If the EV3 does not appear in the list, switch the connection to <b>USB (firmware 4.0)</b> (firmware 4.1 changed how USB connects).</li><li><b>To connect by Bluetooth</b> (firmware 4.1 or later, Chrome or Edge on a computer): ① On the EV3 menu, open the settings tab on the right → <b>Add new computer</b> (the screen shows “Connect with the Bluetooth menu on your computer”). ② On the computer, open Bluetooth settings → Add device → choose the EV3 name (e.g. robot). ③ When the EV3 shows “Saved! Now connect…”, choose <b>Bluetooth (paired)</b> here → Connect → pick the EV3. You only need to pair once.</li></ol>',
 'b.rm_color_is.tip': 'If you pick a color other than red, yellow, green, blue, white or none (such as black or brown), the sensor is set up to detect it too. Close colors can swap under different lighting, so test with your real objects first. EV3 chooses from black, blue, green, yellow, red, white and brown. One sensor can tell apart at most 7 colors plus none (firmware limit).',
 'b.rm_display_text.tip': 'The hub screen font only has English letters, digits and symbols, so other scripts are not shown. Use “print” to show them in the terminal.',
 'warn.ascii': 'The hub screen only shows English letters, digits and symbols. Other characters will not appear.',
},
'ja': {
 'transport.btc': 'Bluetooth (ペアリング)',
 'err.btcOpen': 'Bluetooth 接続を開けません。EV3 の電源が入っていて近くにあるか、ほかのアプリ (Pybricks Code など) やほかのパソコンがつながっていないか確認してください。それでもだめなら、パソコンの Bluetooth 設定で EV3 を削除し、EV3 メニュー → 設定 → Add new computer でペアリングし直してください。',
 'err.btcNotPybricks': '選んだポートは EV3 の Pybricks 接続ではありません (Windows が Bluetooth 用に作った COM ポートは開けません)。一覧から EV3 の名前 (Pybricks) を選んでください。一覧にないときは、パソコンの Bluetooth 設定で EV3 を削除し、EV3 メニュー → 設定 → Add new computer でペアリングし直してください。',
 'msg.btcPair': '一覧に EV3 がないとき: ① EV3 メニュー → 設定 → Add new computer でペアリングしたか確認。② 古いファームウェアのときにペアリングしたことがあれば、パソコンの Bluetooth 設定で EV3 を削除してペアリングし直す (Windows のデバイス マネージャーで「ほかのデバイス → Pybricks」と表示されるはず)。③ Shift を押したまま「ハブ接続」を押すと、すべてのシリアルポートを表示します。',
 'msg.usbEmpty': '一覧にハブがないとき: USB ケーブルとハブの電源を確認してください。EV3 のファームウェアが 4.0 なら接続方法「USB (ファームウェア 4.0)」を使います。Shift を押したまま「ハブ接続」を押すと、すべてのシリアルポートを表示します。',
 'transport.usbOld': 'USB (ファームウェア 4.0)',
 'err.noSerial': 'このブラウザーは Web Serial に対応していません。パソコンの Chrome か Edge を使ってください。',
 'help.fw.ev3.body': f'<ol><li>{LINK} → 設定 (⚙) → <b>Pybricks ファームウェアをインストール</b> → EV3。</li><li>EV3 の電源が切れた状態で<b>右ボタン</b>を押したまま<b>中央ボタン</b>を押すと、画面に “Updating…” と出ます (ファームウェア更新モード)。</li><li>USB ケーブルでつなぎ、案内どおりにインストールします。ev3dev の SD カードは抜いておいてください。</li><li>このエディターでは EV3 は <b>USB</b> でつなぎます。一覧に EV3 が出ないときは、接続方法を <b>USB (ファームウェア 4.0)</b> に変えてみてください (ファームウェア 4.1 から USB のつなぎ方が変わりました)。</li><li><b>Bluetooth でつなぐには</b> (ファームウェア 4.1 以降、パソコンの Chrome・Edge): ① EV3 メニューの右の設定タブ → <b>Add new computer</b> (画面に “Connect with the Bluetooth menu on your computer”)。② パソコンの Bluetooth 設定 → デバイスの追加 → EV3 の名前 (例: robot) を選ぶ。③ EV3 に “Saved! Now connect…” と出たら、このエディターで接続方法 <b>Bluetooth (ペアリング)</b> → ハブ接続 → 一覧から EV3 を選ぶ。ペアリングは最初の 1 回だけです。</li></ol>',
 'b.rm_color_is.tip': '赤・黄・緑・青・白・なし以外の色 (黒・茶など) を選ぶと、その色も見分けるようにセンサーの設定が自動で追加されます。近い色は照明で入れ替わることがあるので、実物で先に確かめてください。EV3 は黒・青・緑・黄・赤・白・茶から選びます。1つのセンサーで見分けられる色は「なし」を除いて7色までです (ファームウェアの上限)。',
 'b.rm_display_text.tip': 'ハブの画面フォントには英字・数字・記号しかないため、日本語は表示されません。日本語は「出力する」でターミナルに出してください。',
 'warn.ascii': 'ハブの画面には英字・数字・記号しか表示されません。それ以外の文字は出ません。',
},
'zh-CN': {
 'transport.btc': '蓝牙（配对）',
 'err.btcOpen': '无法打开蓝牙连接。请确认 EV3 已开机且在附近，并且没有其他应用（如 Pybricks Code）或其他电脑正在连接。仍然不行时，请在电脑的蓝牙设置中删除 EV3，再通过 EV3 菜单 → 设置 → Add new computer 重新配对。',
 'err.btcNotPybricks': '选择的端口不是 EV3 的 Pybricks 连接（Windows 为蓝牙创建的 COM 端口无法打开）。请在列表中选择 EV3 的名称（Pybricks）。如果列表中没有，请在电脑的蓝牙设置中删除 EV3，再通过 EV3 菜单 → 设置 → Add new computer 重新配对。',
 'msg.btcPair': '列表中没有 EV3 时：① 确认已通过 EV3 菜单 → 设置 → Add new computer 配对。② 如果以前用旧固件配对过，请在电脑的蓝牙设置中删除 EV3 后重新配对（Windows 设备管理器中应显示为“其他设备 → Pybricks”）。③ 按住 Shift 点击“连接主机”会列出所有串口。',
 'msg.usbEmpty': '列表中没有主机时：请检查 USB 线和主机电源。EV3 固件为 4.0 时请使用“USB（固件 4.0）”。按住 Shift 点击“连接主机”会列出所有串口。',
 'transport.usbOld': 'USB（固件 4.0）',
 'err.noSerial': '此浏览器不支持 Web Serial。请在电脑上使用 Chrome 或 Edge。',
 'help.fw.ev3.body': f'<ol><li>{LINK} → 设置 (⚙) → <b>安装 Pybricks 固件</b> → EV3。</li><li>在 EV3 关机状态下按住<b>右键</b>再按<b>中间键</b>，屏幕会显示 “Updating…”（固件更新模式）。</li><li>用 USB 线连接并按提示安装。如插有 ev3dev SD 卡请先取出。</li><li>在本编辑器中 EV3 通过 <b>USB</b> 连接。如果列表中没有 EV3，请把连接方式改为 <b>USB（固件 4.0）</b>（固件 4.1 起 USB 连接方式有变化）。</li><li><b>用蓝牙连接</b>（固件 4.1 及以上，电脑上的 Chrome 或 Edge）：① 在 EV3 菜单右侧的设置页 → <b>Add new computer</b>（屏幕显示 “Connect with the Bluetooth menu on your computer”）。② 在电脑的蓝牙设置 → 添加设备 → 选择 EV3 的名称（如 robot）。③ EV3 显示 “Saved! Now connect…” 后，在本编辑器选择连接方式 <b>蓝牙（配对）</b> → 连接主机 → 在列表中选 EV3。只需配对一次。</li></ol>',
 'b.rm_color_is.tip': '选择红、黄、绿、蓝、白、无以外的颜色（如黑、棕）时，会自动加入让传感器也能识别该颜色的设置。相近的颜色可能因光照而互相误读，请先用实物确认。EV3 可在黑、蓝、绿、黄、红、白、棕中选择。一个传感器最多区分 7 种颜色（不含“无”，固件上限）。',
 'b.rm_display_text.tip': '主机屏幕字体只有英文字母、数字和符号，中文不会显示。中文请用“输出”在终端显示。',
 'warn.ascii': '主机屏幕只显示英文字母、数字和符号，其他文字不会出现。',
},
'zh-TW': {
 'transport.btc': '藍牙（配對）',
 'err.btcOpen': '無法開啟藍牙連線。請確認 EV3 已開機且在附近，並且沒有其他應用程式（如 Pybricks Code）或其他電腦正在連線。仍然不行時，請在電腦的藍牙設定中移除 EV3，再透過 EV3 選單 → 設定 → Add new computer 重新配對。',
 'err.btcNotPybricks': '選擇的連接埠不是 EV3 的 Pybricks 連線（Windows 為藍牙建立的 COM 連接埠無法開啟）。請在清單中選擇 EV3 的名稱（Pybricks）。如果清單中沒有，請在電腦的藍牙設定中移除 EV3，再透過 EV3 選單 → 設定 → Add new computer 重新配對。',
 'msg.btcPair': '清單中沒有 EV3 時：① 確認已透過 EV3 選單 → 設定 → Add new computer 配對。② 如果以前用舊韌體配對過，請在電腦的藍牙設定中移除 EV3 後重新配對（Windows 裝置管理員中應顯示為「其他裝置 → Pybricks」）。③ 按住 Shift 點擊「連線主機」會列出所有序列埠。',
 'msg.usbEmpty': '清單中沒有主機時：請檢查 USB 線和主機電源。EV3 韌體為 4.0 時請使用「USB（韌體 4.0）」。按住 Shift 點擊「連線主機」會列出所有序列埠。',
 'transport.usbOld': 'USB（韌體 4.0）',
 'err.noSerial': '此瀏覽器不支援 Web Serial。請在電腦上使用 Chrome 或 Edge。',
 'help.fw.ev3.body': f'<ol><li>{LINK} → 設定 (⚙) → <b>安裝 Pybricks 韌體</b> → EV3。</li><li>在 EV3 關機狀態下按住<b>右鍵</b>再按<b>中間鍵</b>，螢幕會顯示 「Updating…」（韌體更新模式）。</li><li>用 USB 線連線並按提示安裝。如插有 ev3dev SD 卡請先取出。</li><li>在本編輯器中 EV3 透過 <b>USB</b> 連線。如果清單中沒有 EV3，請把連線方式改為 <b>USB（韌體 4.0）</b>（韌體 4.1 起 USB 連線方式有變化）。</li><li><b>用藍牙連線</b>（韌體 4.1 以上，電腦上的 Chrome 或 Edge）：① 在 EV3 選單右側的設定頁 → <b>Add new computer</b>（螢幕顯示 「Connect with the Bluetooth menu on your computer」）。② 在電腦的藍牙設定 → 新增裝置 → 選擇 EV3 的名稱（如 robot）。③ EV3 顯示 「Saved! Now connect…」 後，在本編輯器選擇連線方式 <b>藍牙（配對）</b> → 連線主機 → 在清單中選 EV3。只需配對一次。</li></ol>',
 'b.rm_color_is.tip': '選擇紅、黃、綠、藍、白、無以外的顏色（如黑、棕）時，會自動加入讓感測器也能辨識該顏色的設定。相近的顏色可能因光線而互相誤讀，請先用實物確認。EV3 可在黑、藍、綠、黃、紅、白、棕中選擇。一個感測器最多區分 7 種顏色（不含「無」，韌體上限）。',
 'b.rm_display_text.tip': '主機螢幕字型只有英文字母、數字和符號，中文不會顯示。中文請用「輸出」在終端顯示。',
 'warn.ascii': '主機螢幕只顯示英文字母、數字和符號，其他文字不會出現。',
},
'es': {
 'transport.btc': 'Bluetooth (emparejado)',
 'err.btcOpen': 'No se pudo abrir la conexión Bluetooth. Comprueba que el EV3 esté encendido y cerca, y que ninguna otra app (como Pybricks Code) u ordenador esté conectado. Si sigue fallando, quita el EV3 en los ajustes Bluetooth del ordenador y vuelve a emparejarlo con menú del EV3 → Ajustes → Add new computer.',
 'err.btcNotPybricks': 'El puerto elegido no es la conexión Pybricks del EV3 (los puertos COM que Windows crea para Bluetooth no se pueden abrir). Elige el nombre del EV3 (Pybricks) en la lista. Si no aparece, quita el EV3 en los ajustes Bluetooth del ordenador y vuelve a emparejarlo con menú del EV3 → Ajustes → Add new computer.',
 'msg.btcPair': 'Si el EV3 no aparece: ① comprueba que lo emparejaste con menú del EV3 → Ajustes → Add new computer. ② Si lo emparejaste antes con un firmware antiguo, quítalo en los ajustes Bluetooth del ordenador y vuelve a emparejarlo (en el Administrador de dispositivos de Windows debe verse como «Otros dispositivos → Pybricks»). ③ Mantén Shift y pulsa «Conectar» para ver todos los puertos serie.',
 'msg.usbEmpty': 'Si el hub no aparece: revisa el cable USB y que el hub esté encendido. Con firmware 4.0 del EV3, usa «USB (firmware 4.0)». Mantén Shift y pulsa «Conectar» para ver todos los puertos serie.',
 'transport.usbOld': 'USB (firmware 4.0)',
 'err.noSerial': 'Este navegador no admite Web Serial. Usa Chrome o Edge en un ordenador.',
 'help.fw.ev3.body': f'<ol><li>{LINK} → Ajustes (⚙) → <b>Instalar firmware Pybricks</b> → EV3.</li><li>Con el EV3 apagado, mantén pulsado el <b>botón derecho</b> y pulsa el <b>botón central</b>. La pantalla muestra “Updating…” (modo de actualización).</li><li>Conecta el cable USB y sigue los pasos. Retira antes cualquier tarjeta SD de ev3dev.</li><li>En este editor, el EV3 se conecta por <b>USB</b>. Si el EV3 no aparece en la lista, cambia la conexión a <b>USB (firmware 4.0)</b> (el firmware 4.1 cambió la forma de conectar por USB).</li><li><b>Para conectar por Bluetooth</b> (firmware 4.1 o posterior, Chrome o Edge en un ordenador): ① En el menú del EV3, abre la pestaña de ajustes a la derecha → <b>Add new computer</b> (la pantalla muestra “Connect with the Bluetooth menu on your computer”). ② En el ordenador, abre los ajustes Bluetooth → Añadir dispositivo → elige el nombre del EV3 (p. ej. robot). ③ Cuando el EV3 muestre “Saved! Now connect…”, elige aquí <b>Bluetooth (emparejado)</b> → Conectar → elige el EV3. Solo hay que emparejar una vez.</li></ol>',
 'b.rm_color_is.tip': 'Si eliges un color distinto de rojo, amarillo, verde, azul, blanco o ninguno (como negro o marrón), el sensor se configura para detectarlo también. Los colores cercanos pueden confundirse según la luz; prueba antes con tus objetos reales. El EV3 elige entre negro, azul, verde, amarillo, rojo, blanco y marrón. Un sensor distingue como máximo 7 colores más «ninguno» (límite del firmware).',
 'b.rm_display_text.tip': 'La fuente de la pantalla del hub solo tiene letras inglesas, números y símbolos; las tildes y la ñ no se ven. Usa «imprimir» para verlas en la terminal.',
 'warn.ascii': 'La pantalla del hub solo muestra letras inglesas, números y símbolos. Otros caracteres no aparecerán.',
},
'th': {
 'transport.btc': 'บลูทูธ (จับคู่)',
 'err.btcOpen': 'เปิดการเชื่อมต่อบลูทูธไม่ได้ ตรวจว่า EV3 เปิดอยู่และอยู่ใกล้ และไม่มีแอปอื่น (เช่น Pybricks Code) หรือคอมพิวเตอร์อื่นเชื่อมต่ออยู่ ถ้ายังไม่ได้ ให้ลบ EV3 ในการตั้งค่าบลูทูธของคอมพิวเตอร์แล้วจับคู่ใหม่ผ่านเมนู EV3 → การตั้งค่า → Add new computer',
 'err.btcNotPybricks': 'พอร์ตที่เลือกไม่ใช่การเชื่อมต่อ Pybricks ของ EV3 (พอร์ต COM ที่ Windows สร้างให้บลูทูธเปิดไม่ได้) เลือกชื่อ EV3 (Pybricks) ในรายการ ถ้าไม่มีในรายการ ให้ลบ EV3 ในการตั้งค่าบลูทูธของคอมพิวเตอร์แล้วจับคู่ใหม่ผ่านเมนู EV3 → การตั้งค่า → Add new computer',
 'msg.btcPair': 'ถ้าไม่เห็น EV3 ในรายการ: ① ตรวจว่าจับคู่ผ่านเมนู EV3 → การตั้งค่า → Add new computer แล้ว ② ถ้าเคยจับคู่ตอนใช้เฟิร์มแวร์เก่า ให้ลบ EV3 ในการตั้งค่าบลูทูธของคอมพิวเตอร์แล้วจับคู่ใหม่ (ใน Device Manager ของ Windows ควรเห็นเป็น «Other devices → Pybricks») ③ กด Shift ค้างแล้วคลิก «เชื่อมต่อ» เพื่อดูพอร์ตอนุกรมทั้งหมด',
 'msg.usbEmpty': 'ถ้าไม่เห็นฮับในรายการ: ตรวจสาย USB และว่าเปิดฮับแล้ว ถ้า EV3 ใช้เฟิร์มแวร์ 4.0 ให้ใช้ «USB (เฟิร์มแวร์ 4.0)» กด Shift ค้างแล้วคลิก «เชื่อมต่อ» เพื่อดูพอร์ตอนุกรมทั้งหมด',
 'transport.usbOld': 'USB (เฟิร์มแวร์ 4.0)',
 'err.noSerial': 'เบราว์เซอร์นี้ไม่รองรับ Web Serial ใช้ Chrome หรือ Edge บนคอมพิวเตอร์',
 'help.fw.ev3.body': f'<ol><li>{LINK} → การตั้งค่า (⚙) → <b>ติดตั้งเฟิร์มแวร์ Pybricks</b> → EV3</li><li>ขณะปิด EV3 ให้กด<b>ปุ่มขวา</b>ค้างไว้แล้วกด<b>ปุ่มกลาง</b> หน้าจอจะแสดง “Updating…” (โหมดอัปเดตเฟิร์มแวร์)</li><li>เสียบสาย USB แล้วทำตามขั้นตอน ถอดการ์ด SD ของ ev3dev ออกก่อน</li><li>ในเอดิเตอร์นี้ EV3 เชื่อมต่อผ่าน <b>USB</b> ถ้าไม่เห็น EV3 ในรายการ ให้เปลี่ยนวิธีเชื่อมต่อเป็น <b>USB (เฟิร์มแวร์ 4.0)</b> (ตั้งแต่เฟิร์มแวร์ 4.1 วิธีเชื่อมต่อ USB เปลี่ยนไป)</li><li><b>เชื่อมต่อด้วยบลูทูธ</b> (เฟิร์มแวร์ 4.1 ขึ้นไป, Chrome หรือ Edge บนคอมพิวเตอร์): ① ในเมนู EV3 เปิดแท็บการตั้งค่าทางขวา → <b>Add new computer</b> (หน้าจอแสดง “Connect with the Bluetooth menu on your computer”) ② บนคอมพิวเตอร์ เปิดการตั้งค่าบลูทูธ → เพิ่มอุปกรณ์ → เลือกชื่อ EV3 (เช่น robot) ③ เมื่อ EV3 แสดง “Saved! Now connect…” ให้เลือก <b>บลูทูธ (จับคู่)</b> ที่นี่ → เชื่อมต่อ → เลือก EV3 จับคู่แค่ครั้งแรกครั้งเดียว</li></ol>',
 'b.rm_color_is.tip': 'ถ้าเลือกสีอื่นนอกจากแดง เหลือง เขียว น้ำเงิน ขาว หรือไม่มีสี (เช่น ดำ น้ำตาล) จะเพิ่มการตั้งค่าให้เซนเซอร์รู้จักสีนั้นโดยอัตโนมัติ สีที่ใกล้กันอาจสลับกันตามแสง ควรทดสอบกับวัตถุจริงก่อน EV3 เลือกได้จาก ดำ น้ำเงิน เขียว เหลือง แดง ขาว น้ำตาล เซนเซอร์หนึ่งตัวแยกสีได้สูงสุด 7 สีไม่นับ «ไม่มีสี» (ขีดจำกัดของเฟิร์มแวร์)',
 'b.rm_display_text.tip': 'ฟอนต์บนหน้าจอฮับมีแค่ตัวอักษรอังกฤษ ตัวเลข และสัญลักษณ์ ภาษาไทยจะไม่แสดง ใช้ «พิมพ์» เพื่อแสดงในเทอร์มินัล',
 'warn.ascii': 'หน้าจอฮับแสดงได้แค่ตัวอักษรอังกฤษ ตัวเลข และสัญลักษณ์ ตัวอักษรอื่นจะไม่แสดง',
},
}

def main():
    keys = list(TEXT['ko'])
    for lang, d in TEXT.items():
        assert list(d) == keys, lang
        p = os.path.join(ROOT, 'js', 'lang', lang + '.js')
        s = open(p, encoding='utf-8').read()
        s = re.sub(r"\n  ['\"]" + KEYS_RE + r"['\"]: .*", '', s)
        m = re.search(r"\n};\s*$", s)
        s = s[:m.start()] + ''.join(f'\n  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},' for k, v in d.items()) + s[m.start():]
        open(p, 'w', encoding='utf-8').write(s)
    print(f'{len(TEXT)}개 언어 × {len(keys)}개 키')

if __name__ == '__main__':
    main()
