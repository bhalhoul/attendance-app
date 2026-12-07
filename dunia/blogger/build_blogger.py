import re, sys
src, out, base = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src, encoding='utf-8').read()
style = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
body = re.search(r'<body>(.*?)<script>', s, re.S).group(1)
script = re.search(r'<script>(.*?)</script>', s, re.S).group(1)
desc = re.search(r'<meta name="description" content="([^"]*)">', s).group(1)

# image paths -> CDN
style = style.replace('url(img/', 'url(' + base)
body = body.replace('src="img/', 'src="' + base)
script = script.replace('src="img/${', 'src="${IMG}${')
script = "const IMG = \"" + base + "\"; /* carpeta de imágenes: cámbiala si alojas las fotos en otro sitio */\n" + script
assert 'img/' not in script.replace(base, ''), 'unconverted img path in script'

# XHTML fixes in body
body = re.sub(r'<(img|input|br|hr|meta|link)([^>]*?)\s*/?>', lambda m: '<%s%s/>' % (m.group(1), m.group(2)), body)
body = re.sub(r'(<input[^>]*?)\schecked(?=[\s/])', r"\1 checked='checked'", body)
body = body.replace('&', '&amp;').replace('&amp;amp;', '&amp;')
body = re.sub(r'&amp;(#?\w+;)', r'&\1', body)

tpl = f'''<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' b:templateVersion='1.0.0' expr:dir='data:blog.languageDirection' lang='es' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
<meta charset='utf-8'/>
<meta content='width=device-width, initial-scale=1' name='viewport'/>
<b:include data='blog' name='all-head-content'/>
<title><data:view.title.escaped/></title>
<meta content='{desc}' name='description'/>
<meta content='#2b0b12' name='theme-color'/>
<link href='https://fonts.googleapis.com' rel='preconnect'/>
<link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
<link href='https://fonts.googleapis.com/css2?family=Anton&amp;family=Cairo:wght@400;600;800&amp;family=Inter:wght@400;500;700&amp;display=swap' rel='stylesheet'/>
<b:skin version='1.0.0'><![CDATA[
/* ---------------------------------------------------------
   Plantilla Blogger: Hamburguesería Dunia
   Carta, precios y fotos: editar en el script al final
   (const MENU) y en la constante IMG.
--------------------------------------------------------- */
{style}
/* ocultar elementos de Blogger */
.blogger-hidden,#main-hidden{{display:none!important}}
]]></b:skin>
</head>
<body>
{body}
<div class='blogger-hidden'>
<b:section class='main' id='main-hidden' maxwidgets='1' showaddelement='no'/>
</div>
<script>
//<![CDATA[
{script}
//]]>
</script>
</body>
</html>
'''
open(out, 'w', encoding='utf-8').write(tpl)
