from pathlib import Path
import base64,json,re
D=Path(__file__).resolve().parent
ROOT=D.parents[1]
stats=json.loads((ROOT/'artifacts/guide/stats.json').read_text(encoding='utf8'))
cards=[]
def add(code,group,title,kind,rule,art,pic='',source='',links='',values=None):
    cards.append(dict(code=code,group=group,title=title,kind=kind,rule=rule,art=art,pic=pic,source=source,links=links.split(),values=values or {}))
# The number is the player level at which the enemy becomes available.
enemies=[
 ('基础机炮，由总基地、机库、要塞或航母出动。','灰黑机体、橙色翼尖、金色舱盖。普通敌机用橙红框。','F01 F03'),
 ('高速接近，机炮基准间隔 1.24 秒。','金色后掠三角翼和前鸭翼，翼尖与背鳍带黄色识别带。','F01 F03'),
 ('低速重甲，翼尖与机身均参与碰撞。','宽直翼和双装甲舱，灰色肩甲上有紫色识别带。','F01 F03'),
 ('机炮配直射导弹，导弹伤害 20，基准间隔 3.76 秒。','四联火箭挂架、橙色识别带。直射弹发射后不转弯。','E05 F02'),
 ('机炮配追踪导弹，导弹伤害 20，基准间隔 3.76 秒。','前掠翼和长导弹挂轨。与 E04 共用弹体，发射后可转向追踪。','E04 F02'),
 ('追击并在接触机体时撞击自爆，不开炮。自爆不给击杀经验。','后掠翼、双尾翼、两侧发动机吊舱。与 G09 共用机模，敌方有目标框。','G09 F03 F04'),
 ('防空扇射，修复附近受损的敌方飞行单位。','低矮装甲堡垒、双联炮、侧舱、青色雷达面板。','F03 F11'),
 ('高速海面巡航，宽扇面扫射，无制导导弹。','短舰体、双联舰艏炮、分层舰桥、横向雷达与两道舰尾水痕。','F03 E10'),
 ('扇射加直射火箭排射，每枚 9.6 伤害，基础间隔 7 秒。','两侧成排火箭巢和前方炮塔，火箭共用导弹模型。','F02 F11'),
 ('宽扇面扫射，追踪导弹齐射 1–5 枚，每枚 11.2 伤害，基础间隔 5.4 秒。','长而收尖的舰艏、前后炮塔、垂直发射井、高桅杆与尾流。','F02 E08'),
 ('扇射、单枚追踪导弹（伤害 11.2）和战机增援。','有中心虚线的起飞滑道、机库、两侧武器架和雷达。','E01 F02 F11'),
 ('扇射加激光。先预警 0.74 秒，再造成 20.8 伤害，基础间隔 8.4 秒。','中央高位光束炮、两侧青色供能塔，橙色虚线转成红色光束。','F05 F06 F11'),
 ('宽扇面扫射、维修和战机增援。没有追踪导弹。','通长甲板、黄色虚线、右侧舰岛、甲板炮与舰尾水痕。','E01 F11'),
 ('扇射、直射火箭（9.6）、追踪齐射（11.2）、激光（20.8）、增援和维修。','大底座叠加机库、跑道、光束炮、火箭巢、双侧炮塔与雷达。','F02 F05 F06 F11 E01'),
 ('扇射。干扰范围内随机停用最多 5 种已选增益的全部层数，离开或摧毁后恢复。','双层雷达横梁、青色灯条、橙色节点。地表紫青虚线圈，雷达紫圈，被动条目显示失效。','F12 U03'),
 ('520 米内引导附近敌机，探测距离增加 30%。','长直翼与背部圆盘雷达。','U12'),
 ('成排发射直射火箭，基准齐射冷却 4.23 秒。','四台发动机与宽大的后掠翼。','U11 S25'),
 ('400 米内周期压缩雷达范围，制造假信号和短暂失联。','紫色翼尖吊舱与垂直天线。','U02 E15'),
 ('每 7 秒从雷达消失 3 秒。肉眼仍可辨认。','扁平深灰飞翼、内嵌双发。','U02'),
 ('贴近地形慢速飞行，发射直射火箭。','主旋翼、短翼挂架和滑橇。','E01'),
 ('击毁敌方运输机补满弹药、清空炮温并修复 15 点。','高翼货舱、尾部舱门。','M06 U12'),
 ('360 米内友军移动速度提升 15%，攻速提升 30%。','白色机身，背部长短通信天线。','U12'),
 ('浮出 6 秒并发射导弹，下潜 8 秒后再次出现。','深灰艇身、指挥塔和潜望镜。','U11'),
 ('位置随机，必须侦察发现。现由九处可破坏设施与主指挥中心组成，下图为整座基地的识别模型，各设施分列于 H 组。击毁后加 3000 分并立即获胜。','双起飞跑道、引导灯、地面机库、通信塔与雷达阵列。','U12 E11 E14 H01')
]
enemy_keys='fighter fast tank striker hunter drone base gunboat base2 warship base3 base4 carrier base5 jammer awacs bomber ew stealth heli cargo command sub hq'.split()
def stable(keys,items):
    # Preserve note IDs when unlock levels or array order change.
    keys=keys+sorted(set(items)-set(keys))
    return ((j,k) for j,k in enumerate(keys,1) if k in items)
for i,key in stable(enemy_keys,stats['ENEMIES']):
    e=stats['ENEMIES'][key]
    lvl=stats['SPAWN_UNLOCKS'].get(key,1)
    rule,art,links=enemies[i-1] if i<=len(enemies) else ('','','')
    industry={'base':'军用机场','base3':'重型机库','base2':'海军港口','base4':'通信中心','base5':'军事工厂','jammer':'预警雷达'}
    if key in industry:
        lvl=1
        rule='战役职能 · '+industry[key]+'。'+rule
    if key=='hq':
        rule+=' '+'，'.join(f"{r['name']} {r['hp']} 生命、首阶段每 {r['interval']*1.24:.2f} 秒增援一次" for r in stats['difficulties'].values())+'。'
    if e.get('marine'):
        fleet=stats['fleet']
        rule+=f" 在总基地周围 {fleet['inner']} 至 {fleet['outer']} 米的海面出动，独立于战机编队。"
    if e.get('jamRadius'):rule+=f" 干扰半径 {e['jamRadius']} 米。"
    if e.get('scale') and e['scale']!=1:art+=f" 机体比例 {e['scale']} 倍。" 
    if 'heal' in e:rule+=f" {e['healRadius']} 米内每秒修复 {e['heal']} 点。"
    if 'launch' in e:rule+=f" 基础间隔 {e['launch']} 秒，从跑道起飞，最多同时维持 {e['capacity']} 架。"
    if key in stats['ENEMY_LIMITS']:rule+=f" 常规生产上限 {stats['ENEMY_LIMITS'][key]} 个。"
    side='地面' if e.get('ground') else '海上' if e.get('marine') else '空中'
    tune=stats['offensive']
    if side=='空中' and e['damage'] and key!='drone':rule+=' 连射三轮，每轮至少三发。'
    if side=='空中':rule+=' 空中相撞扣除我方最大生命的 30%，敌机解体。'
    else:rule+=' 撞击实体立即坠毁，可从上方越过。'
    rule+=' 武器数值为等级与难度修正前的基准值。'
    add('E%02d'%i,'敌人',e['name'],f'第 {lvl} 波 · {side}',rule,art,e['model']+'-iso','combat.js / '+key+' · unit-models.js / '+e['model'],links,
        {'生命':e['hp'],'速度':round(e['speed']*(tune['airSpeed'] if side=='空中' else 1),1),'炮伤':'—' if key=='drone' else round(e['damage']*tune['damage']*(tune['airDamage'] if side=='空中' else 1),1),'碰撞':'−30%' if side=='空中' else '坠毁','基础经验':e['xp']})

buffs=[
    ('共用弹道', '同一机炮弹迹出现得更密，弹药读数变化更快。没有新增炮管。', 'F01 U02'),
    ('飞行反馈', '速度读数和移动速度变化，沿用原有尾焰和翼尖航迹。', 'A03 U02'),
    ('数值', '弹头和命中特效不变，敌方血条减少更多。没有穿透多目标的机制。', 'F01 F03'),
    ('状态特效', '主机周围出现青色点状环，护盾吸收伤害时有专门音效。', 'F08 S19'),
    ('共用特效', '暴击命中时爆点尺寸参数从 2 变为 4。准星不变。', 'F04'),
    ('数值', '沿用暴击爆点，倍率没有单独的数字飘字或特效。', 'F04'),
    ('弹体模型', '八棱弹身、青色导引头、橙色环带、十字尾翼与尾烟。敌我共用弹体。', 'M01 F02'),
    ('范围特效', '浅青色点状椭圆向外扩散，弹幕消失。不会清掉激光。', 'F10 E06'),
    ('飞行模型', '与 E06 共用双尾翼机模，以友方投射物形式飞向目标。', 'E06 F04'),
    ('友军模型', '青色翼尖和舱盖，带友方青框，分列主机后侧。与自由飞行的装饰编队不同。', 'M02 A04 F03'),
    ('支援模型', '地面出现青色识别板与双联炮塔，实际发射追踪导弹。', 'M03 M01'),
    ('数值', '只改变生命读数。没有纳米机模型，也不使用敌方维修绿环。', 'U02 F11'),
    ('状态特效', '低生命时机身外出现淡金色点环，减伤仅作用于护盾吸收后的机体伤害。', 'F09 U02'),
    ('数值', '生命读数回升，沿用击破提示。没有可拾取物或吸血连线。', 'U02 F04'),
    ('状态特效', '机身淡出，周围显示淡紫色点环。', 'F13 M02'),
    ('左右副炮', '左右机翼各有一座炮架，两侧同时开火，总伤害不变。', 'F01 S05'),
    ('仪表反馈', '雷达量程数字和点位比例改变，没有新增机载天线。', 'U02'),
    ('光束特效', '金色外沿、浅黄亮芯，显示 0.18 秒。与敌方红色激光分色。', 'F07 F06'),
    ('谐振增幅核心','紫晶圆柱、合金环和金色触点，装在翼根。3 级解锁技能后出现，最多 3 层。','K01 K08'),
 ]
upgrade_keys='rapid speed damage shield crit critDamage missile flare drone wingman ground regen armor vampire cloak secondary radar laser amp war glass overclock salvage salvo legion fort rage ember marshal'.split()
upgrades={u['id']:u for u in stats['UPGRADES']}
for i,key in stable(upgrade_keys,upgrades):
    u=upgrades[key]
    kind,art,links=buffs[i-1] if i<=len(buffs) else ('被动','','')
    add('G%02d'%i,'增益',u['name'],kind,u['description'],art,'card-'+key,'upgrades.js / '+key+' · combat.js',links)
    cards[-1]['kind']=['普通','稀有','史诗','传说'][u['rarity']]+' · '+str(u['price'])+' 金币'+(' · 唯一' if u.get('single') else ' 起')
    part=stats['gearInfo'][key]
    cards[-1].update(gear='gear-'+key,part=part['name'],voxels=part['count'])
    cards[-1]['source']+=' · upgrade-models.js / '+key
    ranks=stats['ranks'][key]
    cards[-1]['ranks']={k:[r[k] for r in ranks[1:]] for k in ranks[0] if not u.get('single') and key!='amp' and any(r[k]!=ranks[0][k] for r in ranks[1:])}
