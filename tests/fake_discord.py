import socket, struct, json, os, threading
d=os.environ.get('FAKE_XDG','/tmp/xdg'); os.makedirs(d,exist_ok=True); p=os.path.join(d,'discord-ipc-0')
if os.path.exists(p): os.remove(p)
s=socket.socket(socket.AF_UNIX); s.bind(p); s.listen(1)
log=open(os.environ.get('FAKE_LOG','/tmp/fake_discord.log'),'w')
def rd(c,n):
    b=b''
    while len(b)<n:
        x=c.recv(n-len(b))
        if not x: raise SystemExit
        b+=x
    return b
c,_=s.accept()
while True:
    op,ln=struct.unpack('<II',rd(c,8)); d=json.loads(rd(c,ln))
    log.write(json.dumps({'op':op,'d':d},ensure_ascii=False)+'\n'); log.flush()
    if op==0: r={'cmd':'DISPATCH','evt':'READY','data':{'user':{'username':'lenny','global_name':'Lenny'}}}
    else: r={'cmd':'SET_ACTIVITY','evt':None,'data':d['args'].get('activity'),'nonce':d.get('nonce')}
    b=json.dumps(r).encode(); c.sendall(struct.pack('<II',1,len(b))+b)
