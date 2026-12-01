import base64,sys
d='img/'
b=lambda p:base64.b64encode(open(d+p,'rb').read()).decode()
s=open('circulo.src.html').read()
s=s.replace('__ROMANA__',b('romana.jpg'))
for k in ['romana','chorosa','bronze','ornada','sol','ferro','bauta','fludd']:
    s=s.replace(f'__G_{k.upper()}__',b(f'g/{k}.png'))
open('circulo.html','w').write(s)
if len(sys.argv)>1:
    H="Number((location.hash.match(/s=(\\d)/)||[])[1])"
    assert H in s
    for k in range(10):
        open(f"{sys.argv[1]}/circulo_s{k}.html","w").write(s.replace(H,str(k)).replace("</style>",".cap,.lab{transition:none!important}</style>",1))
