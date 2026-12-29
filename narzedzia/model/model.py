# Blender: upraszcza gęstą siatkę kózki i wypieka na niej miękkie cienie. python model.py wejście.json wyjście.json liczba_trójkątów
import bpy,json,sys,numpy as np
A,O,N=sys.argv[1],sys.argv[2],int(sys.argv[3]);q=json.load(open(A));P=np.array(q['p'],np.float32).reshape(-1,3);I=np.array(q['i'],np.int32).reshape(-1,3)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
B=np.stack([P[:,0],-P[:,2],P[:,1]],1);m=bpy.data.meshes.new('k');m.from_pydata(B.tolist(),[],I.tolist());o=bpy.data.objects.new('k',m);S.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
# więcej szczegółu na głowie, mniej na tułowiu
g=o.vertex_groups.new(name='w');h=P[:,1].max();c=P[P[:,1]>h*.8].mean(0);w=np.clip((np.linalg.norm(P-c,axis=1)-.10)/.14,0,1)
for k in range(11):
    ix=np.nonzero(np.round(w*10)==k)[0]
    if len(ix): g.add(ix.tolist(),k/10,'REPLACE')
d=o.modifiers.new('d','DECIMATE');d.ratio=N/len(I);d.vertex_group='w';d.vertex_group_factor=.75;d.use_symmetry=False;bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth();print('trójkąty',len(m.polygons),'punkty',len(m.vertices))
a=m.color_attributes.new('ao','FLOAT_COLOR','POINT');m.color_attributes.active_color=a
t=bpy.data.materials.new('b');t.use_nodes=True;m.materials.append(t)
bpy.ops.mesh.primitive_plane_add(size=6);bpy.context.object.select_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o
S.world=bpy.data.worlds.new('w');S.world.light_settings.distance=.35;S.render.engine='CYCLES';S.cycles.samples=192;S.cycles.device='CPU';S.render.bake.target='VERTEX_COLORS'
bpy.ops.object.bake(type='AO')
n=len(m.vertices);v=np.empty(n*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);k=np.empty(n*4,np.float32);m.color_attributes['ao'].data.foreach_get('color',k);k=k.reshape(-1,4)[:,0];m.calc_loop_triangles();T=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',T)
print('cień',k.min(),k.mean(),k.max());json.dump(dict(p=np.round(np.stack([v[:,0],v[:,2],-v[:,1]],1),5).ravel().tolist(),a=np.round(k,3).tolist(),i=T.tolist()),open(O,'w'))
