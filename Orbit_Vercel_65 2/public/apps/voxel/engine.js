
'use strict';
function launchTerra(){
(function(){
/* ============================== UTILS ============================== */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const lerp=(a,b,t)=>a+(b-a)*t;
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rnd=Math.random, rndi=n=>Math.floor(rnd()*n), choice=a=>a[rndi(a.length)];
function mulberry(seed){let a=seed>>>0;return function(){a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function seedHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const TOUCH=(matchMedia&&matchMedia('(pointer:coarse)').matches)||('ontouchstart'in window&&navigator.maxTouchPoints>0);
const MOBILE=TOUCH&&Math.min(screen.width,screen.height)<900;

/* ============================== CONSTANTS ============================== */
const CH=16, WH=320, MIN_Y=-64, DEPTH=WH-MIN_Y, WORLD_BORDER=15000000;
let WATER_Y=63; // per-world sea level; old terrain profiles keep Y=14
const insideWorld=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-WORLD_BORDER&&x<WORLD_BORDER&&z>=-WORLD_BORDER&&z<WORLD_BORDER;
const insideChunk=(cx,cz)=>Number.isInteger(cx)&&Number.isInteger(cz)&&insideWorld(cx*CH,cz*CH);
const MODES=['survival','creative','adventure','spectator'];
const isSpectator=()=>CFG.mode==='spectator', invulnerable=()=>CFG.mode==='creative'||isSpectator(), canEdit=()=>CFG.mode==='survival'||CFG.mode==='creative';
const DAY_DEFAULT=1200;
const CFG_DEF={rd:MOBILE?3:4,fov:75,sens:1,mus:0,sunAudio:true,sfx:0.8,part:true,clouds:true,autojump:TOUCH,mode:'survival',dayLen:DAY_DEFAULT,quality:MOBILE?'low':'medium',weather:'auto',needs:true,difficulty:'normal',strictTools:true,keepItems:false,classicSurvival:true,jpClassic:true,jpFog:true,jpIce:true,allowCheats:false,moveLayout:"wasd"};
Object.assign(CFG_DEF,{spawnMobs:true,mobCap:24,scale:1,brightness:1,ao:true,bob:true,fog:true,crosshair:true,heldItem:true,autosave:25,fpsCap:0,showWeather:true,waterOpacity:.72,showHand:true,invertY:false,showHud:true,javaControls:true});
let CFG=Object.assign({},CFG_DEF);
const SPLASHES=["The wilderness remembers.","100% cube-certified!","Now with caves!","Herobrine not included!","Diamonds are down there!","Also try building!","Creepers? Never heard of them.","Infinite-ish worlds!","Made of pure pixels!","Torches: not just décor!"];
const BIOME_NAMES=['Plains','Forest','Desert','Snowfields','Mountains'];

/* block registry: tiles=[top,side,bottom] */
const REG={
 1:{name:'Grass Block',tiles:[0,1,2],hard:.5,solid:true,drop:[[2,1]],cls:'grass'},
 2:{name:'Dirt',tiles:[2,2,2],hard:.45,solid:true,cls:'grass'},
 3:{name:'Stone',tiles:[3,3,3],hard:1.15,solid:true,drop:[[4,1]],cls:'stone'},
 4:{name:'Cobblestone',tiles:[4,4,4],hard:1.25,solid:true,cls:'stone'},
 5:{name:'Sand',tiles:[5,5,5],hard:.4,solid:true,cls:'sand'},
 6:{name:'Sandstone',tiles:[7,6,7],hard:.85,solid:true,cls:'stone'},
 7:{name:'Oak Log',tiles:[9,8,9],hard:1.0,solid:true,cls:'wood'},
 8:{name:'Leaves',tiles:[10,10,10],hard:.25,solid:true,drop:[[103,.08]],cls:'leaf'},
 9:{name:'Oak Planks',tiles:[11,11,11],hard:.75,solid:true,cls:'wood'},
 10:{name:'Glass',tiles:[12,12,12],hard:.3,solid:true,drop:[],cls:'glass'},
 11:{name:'Bricks',tiles:[13,13,13],hard:1.3,solid:true,cls:'stone'},
 12:{name:'Stone Bricks',tiles:[14,14,14],hard:1.3,solid:true,cls:'stone'},
 13:{name:'Glowstone',tiles:[15,15,15],hard:.5,solid:true,light:14,cls:'glass'},
 14:{name:'Coal Ore',tiles:[16,16,16],hard:1.5,solid:true,drop:[[100,1]],xp:5,cls:'stone'},
 15:{name:'Iron Ore',tiles:[17,17,17],hard:1.7,solid:true,xp:8,cls:'stone'},
 16:{name:'Gold Ore',tiles:[18,18,18],hard:1.9,solid:true,drop:[[16,1]],xp:12,cls:'stone'},
 17:{name:'Diamond Ore',tiles:[19,19,19],hard:2.3,solid:true,drop:[[102,1]],xp:25,cls:'stone'},
 18:{name:'Bedrock',tiles:[20,20,20],hard:Infinity,solid:true,cls:'stone'},
 19:{name:'Water',tiles:[29,29,29],hard:Infinity,solid:false,kind:'water',cls:'sand'},
 20:{name:'Snowy Grass',tiles:[21,22,2],hard:.5,solid:true,drop:[[2,1]],cls:'snow'},
 21:{name:'Cactus',tiles:[24,23,24],hard:.55,solid:true,cls:'leaf'},
 22:{name:'Torch',tiles:[25,25,25],hard:.05,solid:false,kind:'torch',light:12,cls:'wood'},
 23:{name:'Poppy',tiles:[26,26,26],hard:.02,solid:false,kind:'cross',cls:'leaf'},
 24:{name:'Dandelion',tiles:[27,27,27],hard:.02,solid:false,kind:'cross',cls:'leaf'},
 25:{name:'Tall Grass',tiles:[28,28,28],hard:.02,solid:false,kind:'cross',drop:[],cls:'leaf'},
 26:{name:'Snow Block',tiles:[21,21,21],hard:.45,solid:true,cls:'snow'},
 100:{name:'Coal',item:true,cls:'stone'},
 101:{name:'Gold',item:true,cls:'stone'},
 102:{name:'Diamond',item:true,cls:'glass'},
 103:{name:'Stick',item:true,cls:'wood'}
};
Object.assign(REG,{104:{name:'Wild Berries',item:true,food:14,cls:'leaf'},105:{name:'Raw Meat',item:true,food:12,cls:'grass'},106:{name:'Cooked Meat',item:true,food:35,cls:'grass'},107:{name:'Wooden Pickaxe',item:true,tool:'stone',power:2.2,cls:'wood'},108:{name:'Stone Pickaxe',item:true,tool:'stone',power:3.6,cls:'stone'},109:{name:'Iron Pickaxe',item:true,tool:'stone',power:5.2,cls:'stone'},110:{name:'Diamond Pickaxe',item:true,tool:'stone',power:7.5,cls:'stone'},111:{name:'Stone Axe',item:true,tool:'wood',power:4,cls:'wood'},112:{name:'Iron Sword',item:true,weapon:3,cls:'stone'},113:{name:'Iron Ingot',item:true,cls:'stone'},114:{name:'Stone Shovel',item:true,tool:'grass',power:3.5,cls:'stone'}});
Object.assign(REG,{27:{name:"Slate",tiles:[30,30,30],hard:1.6,solid:true,cls:"stone"},28:{name:"Mossy Stone",tiles:[31,31,31],hard:1.1,solid:true,cls:"stone"},29:{name:"Packed Earth",tiles:[2,2,2],hard:.8,solid:true,cls:"grass"},30:{name:"Charcoal Block",tiles:[20,20,20],hard:1.1,solid:true,cls:"stone"}});
Object.assign(REG,{115:{name:'Wooden Axe',item:true,tool:'wood',power:2.5,cls:'wood'},116:{name:'Iron Axe',item:true,tool:'wood',power:5.5,cls:'wood'},117:{name:'Diamond Axe',item:true,tool:'wood',power:8,cls:'wood'},118:{name:'Wooden Sword',item:true,weapon:2,cls:'wood'},119:{name:'Stone Sword',item:true,weapon:2.5,cls:'stone'},120:{name:'Diamond Sword',item:true,weapon:5,cls:'stone'},121:{name:'Wooden Shovel',item:true,tool:'grass',power:2,cls:'wood'},122:{name:'Iron Shovel',item:true,tool:'grass',power:5,cls:'stone'},123:{name:'Diamond Shovel',item:true,tool:'grass',power:7,cls:'stone'},124:{name:'Berry Stew',item:true,food:40,cls:'leaf'},125:{name:'Hunter Meal',item:true,food:60,cls:'grass'}});
REG[0]={name:"Empty hand",item:true,cls:"grass"};
const MC_NAMES=["acacia_button","acacia_door","acacia_fence","acacia_fence_gate","acacia_hanging_sign","acacia_leaves","acacia_log","acacia_planks","acacia_pressure_plate","acacia_sapling","acacia_shelf","acacia_sign","acacia_slab","acacia_stairs","acacia_trapdoor","acacia_wall_hanging_sign","acacia_wall_sign","acacia_wood","activator_rail","air","allium","amethyst_block","amethyst_cluster","ancient_debris","andesite","andesite_slab","andesite_stairs","andesite_wall","anvil","attached_melon_stem","attached_pumpkin_stem","azalea","azalea_leaves","azure_bluet","bamboo","bamboo_block","bamboo_button","bamboo_door","bamboo_fence","bamboo_fence_gate","bamboo_hanging_sign","bamboo_mosaic","bamboo_mosaic_slab","bamboo_mosaic_stairs","bamboo_planks","bamboo_pressure_plate","bamboo_sapling","bamboo_shelf","bamboo_sign","bamboo_slab","bamboo_stairs","bamboo_trapdoor","bamboo_wall_hanging_sign","bamboo_wall_sign","barrel","barrier","basalt","beacon","bedrock","bee_nest","beehive","beetroots","bell","big_dripleaf","big_dripleaf_stem","birch_button","birch_door","birch_fence","birch_fence_gate","birch_hanging_sign","birch_leaves","birch_log","birch_planks","birch_pressure_plate","birch_sapling","birch_shelf","birch_sign","birch_slab","birch_stairs","birch_trapdoor","birch_wall_hanging_sign","birch_wall_sign","birch_wood","black_banner","black_bed","black_candle","black_candle_cake","black_carpet","black_concrete","black_concrete_powder","black_glazed_terracotta","black_shulker_box","black_stained_glass","black_stained_glass_pane","black_terracotta","black_wall_banner","black_wool","blackstone","blackstone_slab","blackstone_stairs","blackstone_wall","blast_furnace","blue_banner","blue_bed","blue_candle","blue_candle_cake","blue_carpet","blue_concrete","blue_concrete_powder","blue_glazed_terracotta","blue_ice","blue_orchid","blue_shulker_box","blue_stained_glass","blue_stained_glass_pane","blue_terracotta","blue_wall_banner","blue_wool","bone_block","bookshelf","brain_coral","brain_coral_block","brain_coral_fan","brain_coral_wall_fan","brewing_stand","brick_slab","brick_stairs","brick_wall","bricks","brown_banner","brown_bed","brown_candle","brown_candle_cake","brown_carpet","brown_concrete","brown_concrete_powder","brown_glazed_terracotta","brown_mushroom","brown_mushroom_block","brown_shulker_box","brown_stained_glass","brown_stained_glass_pane","brown_terracotta","brown_wall_banner","brown_wool","bubble_column","bubble_coral","bubble_coral_block","bubble_coral_fan","bubble_coral_wall_fan","budding_amethyst","bush","cactus","cactus_flower","cake","calcite","calibrated_sculk_sensor","campfire","candle","candle_cake","carrots","cartography_table","carved_pumpkin","cauldron","cave_air","cave_vines","cave_vines_plant","chain_command_block","cherry_button","cherry_door","cherry_fence","cherry_fence_gate","cherry_hanging_sign","cherry_leaves","cherry_log","cherry_planks","cherry_pressure_plate","cherry_sapling","cherry_shelf","cherry_sign","cherry_slab","cherry_stairs","cherry_trapdoor","cherry_wall_hanging_sign","cherry_wall_sign","cherry_wood","chest","chipped_anvil","chiseled_bookshelf","chiseled_copper","chiseled_deepslate","chiseled_nether_bricks","chiseled_polished_blackstone","chiseled_quartz_block","chiseled_red_sandstone","chiseled_resin_bricks","chiseled_sandstone","chiseled_stone_bricks","chiseled_tuff","chiseled_tuff_bricks","chorus_flower","chorus_plant","clay","closed_eyeblossom","coal_block","coal_ore","coarse_dirt","cobbled_deepslate","cobbled_deepslate_slab","cobbled_deepslate_stairs","cobbled_deepslate_wall","cobblestone","cobblestone_slab","cobblestone_stairs","cobblestone_wall","cobweb","cocoa","command_block","comparator","composter","conduit","copper_bars","copper_block","copper_bulb","copper_chain","copper_chest","copper_door","copper_golem_statue","copper_grate","copper_lantern","copper_ore","copper_torch","copper_trapdoor","copper_wall_torch","cornflower","cracked_deepslate_bricks","cracked_deepslate_tiles","cracked_nether_bricks","cracked_polished_blackstone_bricks","cracked_stone_bricks","crafter","crafting_table","creaking_heart","creeper_head","creeper_wall_head","crimson_button","crimson_door","crimson_fence","crimson_fence_gate","crimson_fungus","crimson_hanging_sign","crimson_hyphae","crimson_nylium","crimson_planks","crimson_pressure_plate","crimson_roots","crimson_shelf","crimson_sign","crimson_slab","crimson_stairs","crimson_stem","crimson_trapdoor","crimson_wall_hanging_sign","crimson_wall_sign","crying_obsidian","cut_copper","cut_copper_slab","cut_copper_stairs","cut_red_sandstone","cut_red_sandstone_slab","cut_sandstone","cut_sandstone_slab","cyan_banner","cyan_bed","cyan_candle","cyan_candle_cake","cyan_carpet","cyan_concrete","cyan_concrete_powder","cyan_glazed_terracotta","cyan_shulker_box","cyan_stained_glass","cyan_stained_glass_pane","cyan_terracotta","cyan_wall_banner","cyan_wool","damaged_anvil","dandelion","dark_oak_button","dark_oak_door","dark_oak_fence","dark_oak_fence_gate","dark_oak_hanging_sign","dark_oak_leaves","dark_oak_log","dark_oak_planks","dark_oak_pressure_plate","dark_oak_sapling","dark_oak_shelf","dark_oak_sign","dark_oak_slab","dark_oak_stairs","dark_oak_trapdoor","dark_oak_wall_hanging_sign","dark_oak_wall_sign","dark_oak_wood","dark_prismarine","dark_prismarine_slab","dark_prismarine_stairs","daylight_detector","dead_brain_coral","dead_brain_coral_block","dead_brain_coral_fan","dead_brain_coral_wall_fan","dead_bubble_coral","dead_bubble_coral_block","dead_bubble_coral_fan","dead_bubble_coral_wall_fan","dead_bush","dead_fire_coral","dead_fire_coral_block","dead_fire_coral_fan","dead_fire_coral_wall_fan","dead_horn_coral","dead_horn_coral_block","dead_horn_coral_fan","dead_horn_coral_wall_fan","dead_tube_coral","dead_tube_coral_block","dead_tube_coral_fan","dead_tube_coral_wall_fan","decorated_pot","deepslate","deepslate_brick_slab","deepslate_brick_stairs","deepslate_brick_wall","deepslate_bricks","deepslate_coal_ore","deepslate_copper_ore","deepslate_diamond_ore","deepslate_emerald_ore","deepslate_gold_ore","deepslate_iron_ore","deepslate_lapis_ore","deepslate_redstone_ore","deepslate_tile_slab","deepslate_tile_stairs","deepslate_tile_wall","deepslate_tiles","detector_rail","diamond_block","diamond_ore","diorite","diorite_slab","diorite_stairs","diorite_wall","dirt","dirt_path","dispenser","dragon_egg","dragon_head","dragon_wall_head","dried_ghast","dried_kelp_block","dripstone_block","dropper","emerald_block","emerald_ore","enchanting_table","end_gateway","end_portal","end_portal_frame","end_rod","end_stone","end_stone_brick_slab","end_stone_brick_stairs","end_stone_brick_wall","end_stone_bricks","ender_chest","exposed_chiseled_copper","exposed_copper","exposed_copper_bars","exposed_copper_bulb","exposed_copper_chain","exposed_copper_chest","exposed_copper_door","exposed_copper_golem_statue","exposed_copper_grate","exposed_copper_lantern","exposed_copper_trapdoor","exposed_cut_copper","exposed_cut_copper_slab","exposed_cut_copper_stairs","exposed_lightning_rod","farmland","fern","fire","fire_coral","fire_coral_block","fire_coral_fan","fire_coral_wall_fan","firefly_bush","fletching_table","flower_pot","flowering_azalea","flowering_azalea_leaves","frogspawn","frosted_ice","furnace","gilded_blackstone","glass","glass_pane","glow_lichen","glowstone","gold_block","gold_ore","granite","granite_slab","granite_stairs","granite_wall","grass_block","gravel","gray_banner","gray_bed","gray_candle","gray_candle_cake","gray_carpet","gray_concrete","gray_concrete_powder","gray_glazed_terracotta","gray_shulker_box","gray_stained_glass","gray_stained_glass_pane","gray_terracotta","gray_wall_banner","gray_wool","green_banner","green_bed","green_candle","green_candle_cake","green_carpet","green_concrete","green_concrete_powder","green_glazed_terracotta","green_shulker_box","green_stained_glass","green_stained_glass_pane","green_terracotta","green_wall_banner","green_wool","grindstone","hanging_roots","hay_block","heavy_core","heavy_weighted_pressure_plate","honey_block","honeycomb_block","hopper","horn_coral","horn_coral_block","horn_coral_fan","horn_coral_wall_fan","ice","infested_chiseled_stone_bricks","infested_cobblestone","infested_cracked_stone_bricks","infested_deepslate","infested_mossy_stone_bricks","infested_stone","infested_stone_bricks","iron_bars","iron_block","iron_chain","iron_door","iron_ore","iron_trapdoor","jack_o_lantern","jigsaw","jukebox","jungle_button","jungle_door","jungle_fence","jungle_fence_gate","jungle_hanging_sign","jungle_leaves","jungle_log","jungle_planks","jungle_pressure_plate","jungle_sapling","jungle_shelf","jungle_sign","jungle_slab","jungle_stairs","jungle_trapdoor","jungle_wall_hanging_sign","jungle_wall_sign","jungle_wood","kelp","kelp_plant","ladder","lantern","lapis_block","lapis_ore","large_amethyst_bud","large_fern","lava","lava_cauldron","leaf_litter","lectern","lever","light","light_blue_banner","light_blue_bed","light_blue_candle","light_blue_candle_cake","light_blue_carpet","light_blue_concrete","light_blue_concrete_powder","light_blue_glazed_terracotta","light_blue_shulker_box","light_blue_stained_glass","light_blue_stained_glass_pane","light_blue_terracotta","light_blue_wall_banner","light_blue_wool","light_gray_banner","light_gray_bed","light_gray_candle","light_gray_candle_cake","light_gray_carpet","light_gray_concrete","light_gray_concrete_powder","light_gray_glazed_terracotta","light_gray_shulker_box","light_gray_stained_glass","light_gray_stained_glass_pane","light_gray_terracotta","light_gray_wall_banner","light_gray_wool","light_weighted_pressure_plate","lightning_rod","lilac","lily_of_the_valley","lily_pad","lime_banner","lime_bed","lime_candle","lime_candle_cake","lime_carpet","lime_concrete","lime_concrete_powder","lime_glazed_terracotta","lime_shulker_box","lime_stained_glass","lime_stained_glass_pane","lime_terracotta","lime_wall_banner","lime_wool","lodestone","loom","magenta_banner","magenta_bed","magenta_candle","magenta_candle_cake","magenta_carpet","magenta_concrete","magenta_concrete_powder","magenta_glazed_terracotta","magenta_shulker_box","magenta_stained_glass","magenta_stained_glass_pane","magenta_terracotta","magenta_wall_banner","magenta_wool","magma_block","mangrove_button","mangrove_door","mangrove_fence","mangrove_fence_gate","mangrove_hanging_sign","mangrove_leaves","mangrove_log","mangrove_planks","mangrove_pressure_plate","mangrove_propagule","mangrove_roots","mangrove_shelf","mangrove_sign","mangrove_slab","mangrove_stairs","mangrove_trapdoor","mangrove_wall_hanging_sign","mangrove_wall_sign","mangrove_wood","medium_amethyst_bud","melon","melon_stem","moss_block","moss_carpet","mossy_cobblestone","mossy_cobblestone_slab","mossy_cobblestone_stairs","mossy_cobblestone_wall","mossy_stone_brick_slab","mossy_stone_brick_stairs","mossy_stone_brick_wall","mossy_stone_bricks","moving_piston","mud","mud_brick_slab","mud_brick_stairs","mud_brick_wall","mud_bricks","muddy_mangrove_roots","mushroom_stem","mycelium","nether_brick_fence","nether_brick_slab","nether_brick_stairs","nether_brick_wall","nether_bricks","nether_gold_ore","nether_portal","nether_quartz_ore","nether_sprouts","nether_wart","nether_wart_block","netherite_block","netherrack","note_block","oak_button","oak_door","oak_fence","oak_fence_gate","oak_hanging_sign","oak_leaves","oak_log","oak_planks","oak_pressure_plate","oak_sapling","oak_shelf","oak_sign","oak_slab","oak_stairs","oak_trapdoor","oak_wall_hanging_sign","oak_wall_sign","oak_wood","observer","obsidian","ochre_froglight","open_eyeblossom","orange_banner","orange_bed","orange_candle","orange_candle_cake","orange_carpet","orange_concrete","orange_concrete_powder","orange_glazed_terracotta","orange_shulker_box","orange_stained_glass","orange_stained_glass_pane","orange_terracotta","orange_tulip","orange_wall_banner","orange_wool","oxeye_daisy","oxidized_chiseled_copper","oxidized_copper","oxidized_copper_bars","oxidized_copper_bulb","oxidized_copper_chain","oxidized_copper_chest","oxidized_copper_door","oxidized_copper_golem_statue","oxidized_copper_grate","oxidized_copper_lantern","oxidized_copper_trapdoor","oxidized_cut_copper","oxidized_cut_copper_slab","oxidized_cut_copper_stairs","oxidized_lightning_rod","packed_ice","packed_mud","pale_hanging_moss","pale_moss_block","pale_moss_carpet","pale_oak_button","pale_oak_door","pale_oak_fence","pale_oak_fence_gate","pale_oak_hanging_sign","pale_oak_leaves","pale_oak_log","pale_oak_planks","pale_oak_pressure_plate","pale_oak_sapling","pale_oak_shelf","pale_oak_sign","pale_oak_slab","pale_oak_stairs","pale_oak_trapdoor","pale_oak_wall_hanging_sign","pale_oak_wall_sign","pale_oak_wood","pearlescent_froglight","peony","petrified_oak_slab","piglin_head","piglin_wall_head","pink_banner","pink_bed","pink_candle","pink_candle_cake","pink_carpet","pink_concrete","pink_concrete_powder","pink_glazed_terracotta","pink_petals","pink_shulker_box","pink_stained_glass","pink_stained_glass_pane","pink_terracotta","pink_tulip","pink_wall_banner","pink_wool","piston","piston_head","pitcher_crop","pitcher_plant","player_head","player_wall_head","podzol","pointed_dripstone","polished_andesite","polished_andesite_slab","polished_andesite_stairs","polished_basalt","polished_blackstone","polished_blackstone_brick_slab","polished_blackstone_brick_stairs","polished_blackstone_brick_wall","polished_blackstone_bricks","polished_blackstone_button","polished_blackstone_pressure_plate","polished_blackstone_slab","polished_blackstone_stairs","polished_blackstone_wall","polished_deepslate","polished_deepslate_slab","polished_deepslate_stairs","polished_deepslate_wall","polished_diorite","polished_diorite_slab","polished_diorite_stairs","polished_granite","polished_granite_slab","polished_granite_stairs","polished_tuff","polished_tuff_slab","polished_tuff_stairs","polished_tuff_wall","poppy","potatoes","potted_acacia_sapling","potted_allium","potted_azalea_bush","potted_azure_bluet","potted_bamboo","potted_birch_sapling","potted_blue_orchid","potted_brown_mushroom","potted_cactus","potted_cherry_sapling","potted_closed_eyeblossom","potted_cornflower","potted_crimson_fungus","potted_crimson_roots","potted_dandelion","potted_dark_oak_sapling","potted_dead_bush","potted_fern","potted_flowering_azalea_bush","potted_jungle_sapling","potted_lily_of_the_valley","potted_mangrove_propagule","potted_oak_sapling","potted_open_eyeblossom","potted_orange_tulip","potted_oxeye_daisy","potted_pale_oak_sapling","potted_pink_tulip","potted_poppy","potted_red_mushroom","potted_red_tulip","potted_spruce_sapling","potted_torchflower","potted_warped_fungus","potted_warped_roots","potted_white_tulip","potted_wither_rose","powder_snow","powder_snow_cauldron","powered_rail","prismarine","prismarine_brick_slab","prismarine_brick_stairs","prismarine_bricks","prismarine_slab","prismarine_stairs","prismarine_wall","pumpkin","pumpkin_stem","purple_banner","purple_bed","purple_candle","purple_candle_cake","purple_carpet","purple_concrete","purple_concrete_powder","purple_glazed_terracotta","purple_shulker_box","purple_stained_glass","purple_stained_glass_pane","purple_terracotta","purple_wall_banner","purple_wool","purpur_block","purpur_pillar","purpur_slab","purpur_stairs","quartz_block","quartz_bricks","quartz_pillar","quartz_slab","quartz_stairs","rail","raw_copper_block","raw_gold_block","raw_iron_block","red_banner","red_bed","red_candle","red_candle_cake","red_carpet","red_concrete","red_concrete_powder","red_glazed_terracotta","red_mushroom","red_mushroom_block","red_nether_brick_slab","red_nether_brick_stairs","red_nether_brick_wall","red_nether_bricks","red_sand","red_sandstone","red_sandstone_slab","red_sandstone_stairs","red_sandstone_wall","red_shulker_box","red_stained_glass","red_stained_glass_pane","red_terracotta","red_tulip","red_wall_banner","red_wool","redstone_block","redstone_lamp","redstone_ore","redstone_torch","redstone_wall_torch","redstone_wire","reinforced_deepslate","repeater","repeating_command_block","resin_block","resin_brick_slab","resin_brick_stairs","resin_brick_wall","resin_bricks","resin_clump","respawn_anchor","rooted_dirt","rose_bush","sand","sandstone","sandstone_slab","sandstone_stairs","sandstone_wall","scaffolding","sculk","sculk_catalyst","sculk_sensor","sculk_shrieker","sculk_vein","sea_lantern","sea_pickle","seagrass","short_dry_grass","short_grass","shroomlight","shulker_box","skeleton_skull","skeleton_wall_skull","slime_block","small_amethyst_bud","small_dripleaf","smithing_table","smoker","smooth_basalt","smooth_quartz","smooth_quartz_slab","smooth_quartz_stairs","smooth_red_sandstone","smooth_red_sandstone_slab","smooth_red_sandstone_stairs","smooth_sandstone","smooth_sandstone_slab","smooth_sandstone_stairs","smooth_stone","smooth_stone_slab","sniffer_egg","snow","snow_block","soul_campfire","soul_fire","soul_lantern","soul_sand","soul_soil","soul_torch","soul_wall_torch","spawner","sponge","spore_blossom","spruce_button","spruce_door","spruce_fence","spruce_fence_gate","spruce_hanging_sign","spruce_leaves","spruce_log","spruce_planks","spruce_pressure_plate","spruce_sapling","spruce_shelf","spruce_sign","spruce_slab","spruce_stairs","spruce_trapdoor","spruce_wall_hanging_sign","spruce_wall_sign","spruce_wood","sticky_piston","stone","stone_brick_slab","stone_brick_stairs","stone_brick_wall","stone_bricks","stone_button","stone_pressure_plate","stone_slab","stone_stairs","stonecutter","stripped_acacia_log","stripped_acacia_wood","stripped_bamboo_block","stripped_birch_log","stripped_birch_wood","stripped_cherry_log","stripped_cherry_wood","stripped_crimson_hyphae","stripped_crimson_stem","stripped_dark_oak_log","stripped_dark_oak_wood","stripped_jungle_log","stripped_jungle_wood","stripped_mangrove_log","stripped_mangrove_wood","stripped_oak_log","stripped_oak_wood","stripped_pale_oak_log","stripped_pale_oak_wood","stripped_spruce_log","stripped_spruce_wood","stripped_warped_hyphae","stripped_warped_stem","structure_block","structure_void","sugar_cane","sunflower","suspicious_gravel","suspicious_sand","sweet_berry_bush","tall_dry_grass","tall_grass","tall_seagrass","target","terracotta","test_block","test_instance_block","tinted_glass","tnt","torch","torchflower","torchflower_crop","trapped_chest","trial_spawner","tripwire","tripwire_hook","tube_coral","tube_coral_block","tube_coral_fan","tube_coral_wall_fan","tuff","tuff_brick_slab","tuff_brick_stairs","tuff_brick_wall","tuff_bricks","tuff_slab","tuff_stairs","tuff_wall","turtle_egg","twisting_vines","twisting_vines_plant","vault","verdant_froglight","vine","void_air","wall_torch","warped_button","warped_door","warped_fence","warped_fence_gate","warped_fungus","warped_hanging_sign","warped_hyphae","warped_nylium","warped_planks","warped_pressure_plate","warped_roots","warped_shelf","warped_sign","warped_slab","warped_stairs","warped_stem","warped_trapdoor","warped_wall_hanging_sign","warped_wall_sign","warped_wart_block","water","water_cauldron","waxed_chiseled_copper","waxed_copper_bars","waxed_copper_block","waxed_copper_bulb","waxed_copper_chain","waxed_copper_chest","waxed_copper_door","waxed_copper_golem_statue","waxed_copper_grate","waxed_copper_lantern","waxed_copper_trapdoor","waxed_cut_copper","waxed_cut_copper_slab","waxed_cut_copper_stairs","waxed_exposed_chiseled_copper","waxed_exposed_copper","waxed_exposed_copper_bars","waxed_exposed_copper_bulb","waxed_exposed_copper_chain","waxed_exposed_copper_chest","waxed_exposed_copper_door","waxed_exposed_copper_golem_statue","waxed_exposed_copper_grate","waxed_exposed_copper_lantern","waxed_exposed_copper_trapdoor","waxed_exposed_cut_copper","waxed_exposed_cut_copper_slab","waxed_exposed_cut_copper_stairs","waxed_exposed_lightning_rod","waxed_lightning_rod","waxed_oxidized_chiseled_copper","waxed_oxidized_copper","waxed_oxidized_copper_bars","waxed_oxidized_copper_bulb","waxed_oxidized_copper_chain","waxed_oxidized_copper_chest","waxed_oxidized_copper_door","waxed_oxidized_copper_golem_statue","waxed_oxidized_copper_grate","waxed_oxidized_copper_lantern","waxed_oxidized_copper_trapdoor","waxed_oxidized_cut_copper","waxed_oxidized_cut_copper_slab","waxed_oxidized_cut_copper_stairs","waxed_oxidized_lightning_rod","waxed_weathered_chiseled_copper","waxed_weathered_copper","waxed_weathered_copper_bars","waxed_weathered_copper_bulb","waxed_weathered_copper_chain","waxed_weathered_copper_chest","waxed_weathered_copper_door","waxed_weathered_copper_golem_statue","waxed_weathered_copper_grate","waxed_weathered_copper_lantern","waxed_weathered_copper_trapdoor","waxed_weathered_cut_copper","waxed_weathered_cut_copper_slab","waxed_weathered_cut_copper_stairs","waxed_weathered_lightning_rod","weathered_chiseled_copper","weathered_copper","weathered_copper_bars","weathered_copper_bulb","weathered_copper_chain","weathered_copper_chest","weathered_copper_door","weathered_copper_golem_statue","weathered_copper_grate","weathered_copper_lantern","weathered_copper_trapdoor","weathered_cut_copper","weathered_cut_copper_slab","weathered_cut_copper_stairs","weathered_lightning_rod","weeping_vines","weeping_vines_plant","wet_sponge","wheat","white_banner","white_bed","white_candle","white_candle_cake","white_carpet","white_concrete","white_concrete_powder","white_glazed_terracotta","white_shulker_box","white_stained_glass","white_stained_glass_pane","white_terracotta","white_tulip","white_wall_banner","white_wool","wildflowers","wither_rose","wither_skeleton_skull","wither_skeleton_wall_skull","yellow_banner","yellow_bed","yellow_candle","yellow_candle_cake","yellow_carpet","yellow_concrete","yellow_concrete_powder","yellow_glazed_terracotta","yellow_shulker_box","yellow_stained_glass","yellow_stained_glass_pane","yellow_terracotta","yellow_wall_banner","yellow_wool","zombie_head","zombie_wall_head","black_concrete_slab","black_concrete_stairs","black_wool_slab","black_wool_stairs","blue_concrete_slab","blue_concrete_stairs","blue_wool_slab","blue_wool_stairs","brittle_ice","brown_concrete_slab","brown_concrete_stairs","brown_wool_slab","brown_wool_stairs","calcite_pillar","calcite_slab","calcite_stairs","calcite_wall","chiseled_cinnabar","chiseled_packed_ice","chiseled_soulshale","chiseled_sulfur","cinnabar","cinnabar_brick_slab","cinnabar_brick_stairs","cinnabar_brick_wall","cinnabar_bricks","cinnabar_slab","cinnabar_stairs","cinnabar_wall","cyan_concrete_slab","cyan_concrete_stairs","cyan_wool_slab","cyan_wool_stairs","golden_dandelion","gray_concrete_slab","gray_concrete_stairs","gray_wool_slab","gray_wool_stairs","green_concrete_slab","green_concrete_stairs","green_wool_slab","green_wool_stairs","ice_crystal","icicle","light_blue_concrete_slab","light_blue_concrete_stairs","light_blue_wool_slab","light_blue_wool_stairs","light_gray_concrete_slab","light_gray_concrete_stairs","light_gray_wool_slab","light_gray_wool_stairs","lime_concrete_slab","lime_concrete_stairs","lime_wool_slab","lime_wool_stairs","magenta_concrete_slab","magenta_concrete_stairs","magenta_wool_slab","magenta_wool_stairs","orange_concrete_slab","orange_concrete_stairs","orange_poplar_leaves","orange_wool_slab","orange_wool_stairs","packed_ice_brick_slab","packed_ice_brick_stairs","packed_ice_brick_wall","packed_ice_bricks","pink_concrete_slab","pink_concrete_stairs","pink_wool_slab","pink_wool_stairs","polished_calcite","polished_calcite_brick_slab","polished_calcite_brick_stairs","polished_calcite_brick_wall","polished_calcite_bricks","polished_calcite_slab","polished_calcite_stairs","polished_calcite_wall","polished_cinnabar","polished_cinnabar_slab","polished_cinnabar_stairs","polished_cinnabar_wall","polished_sulfur","polished_sulfur_slab","polished_sulfur_stairs","polished_sulfur_wall","poplar_button","poplar_door","poplar_fence","poplar_fence_gate","poplar_hanging_sign","poplar_log","poplar_planks","poplar_pressure_plate","poplar_sapling","poplar_shelf","poplar_sign","poplar_slab","poplar_stairs","poplar_trapdoor","poplar_wall_hanging_sign","poplar_wall_sign","poplar_wood","potent_sulfur","potted_golden_dandelion","potted_poplar_sapling","purple_concrete_slab","purple_concrete_stairs","purple_wool_slab","purple_wool_stairs","red_concrete_slab","red_concrete_stairs","red_poplar_leaves","red_shrub","red_wool_slab","red_wool_stairs","shelf_mushroom","snow_brick_slab","snow_brick_stairs","snow_brick_wall","snow_bricks","straw_bed","stripped_poplar_log","stripped_poplar_wood","sulfur","sulfur_brick_slab","sulfur_brick_stairs","sulfur_brick_wall","sulfur_bricks","sulfur_slab","sulfur_spike","sulfur_stairs","sulfur_wall","white_concrete_slab","white_concrete_stairs","white_wool_slab","white_wool_stairs","yellow_concrete_slab","yellow_concrete_stairs","yellow_poplar_leaves","yellow_wool_slab","yellow_wool_stairs"], MC_ENTITIES=["acacia_boat","acacia_chest_boat","allay","area_effect_cloud","armadillo","armor_stand","arrow","axolotl","bamboo_chest_raft","bamboo_raft","bat","bee","birch_boat","birch_chest_boat","blaze","block_display","bogged","breeze","breeze_wind_charge","camel","camel_husk","cat","cave_spider","cherry_boat","cherry_chest_boat","chest_minecart","chicken","cod","command_block_minecart","copper_golem","cow","creaking","creeper","dark_oak_boat","dark_oak_chest_boat","dolphin","donkey","dragon_fireball","drowned","egg","elder_guardian","end_crystal","ender_dragon","ender_pearl","enderman","endermite","evoker","evoker_fangs","experience_bottle","experience_orb","eye_of_ender","falling_block","fireball","firework_rocket","fishing_bobber","fox","frog","furnace_minecart","ghast","giant","glow_item_frame","glow_squid","goat","guardian","happy_ghast","hoglin","hopper_minecart","horse","husk","illusioner","interaction","iron_golem","item","item_display","item_frame","jungle_boat","jungle_chest_boat","leash_knot","lightning_bolt","lingering_potion","llama","llama_spit","magma_cube","mangrove_boat","mangrove_chest_boat","mannequin","marker","minecart","mooshroom","mule","nautilus","oak_boat","oak_chest_boat","ocelot","ominous_item_spawner","painting","pale_oak_boat","pale_oak_chest_boat","panda","parched","parrot","phantom","pig","piglin","piglin_brute","pillager","player","polar_bear","pufferfish","rabbit","ravager","salmon","sheep","shulker","shulker_bullet","silverfish","skeleton","skeleton_horse","slime","small_fireball","sniffer","snow_golem","snowball","spawner_minecart","spectral_arrow","spider","splash_potion","spruce_boat","spruce_chest_boat","squid","stray","strider","tadpole","text_display","tnt","tnt_minecart","trader_llama","trident","tropical_fish","turtle","vex","villager","vindicator","wandering_trader","warden","wind_charge","witch","wither","wither_skeleton","wither_skull","wolf","zoglin","zombie","zombie_horse","zombie_nautilus","zombie_villager","zombified_piglin","cushion","frostbite","ice_ball","poplar_boat","poplar_chest_boat","sulfur_cube"];
const MC_IDS=Object.create(null), MC_TILES=[];
const mcPretty=s=>s.replace(/_/g,' ').replace(/\b\w/g,a=>a.toUpperCase());
const mcExisting={grass_block:1,dirt:2,stone:3,cobblestone:4,sand:5,sandstone:6,oak_log:7,oak_leaves:8,oak_planks:9,glass:10,bricks:11,stone_bricks:12,glowstone:13,coal_ore:14,iron_ore:15,gold_ore:16,diamond_ore:17,bedrock:18,water:19,cactus:21,torch:22,poppy:23,dandelion:24,short_grass:25,snow_block:26,air:0,cave_air:0,void_air:0};
const mcDyes={black:'#29282c',blue:'#384b9c',brown:'#755137',cyan:'#2b8995',gray:'#52575c',green:'#547323',light_blue:'#61b8e1',light_gray:'#a5a6a5',lime:'#8fc934',magenta:'#bd56ac',orange:'#e78a32',pink:'#dc91ac',purple:'#8452ac',red:'#b53d3c',white:'#e8e7df',yellow:'#e5c341'};
const mcWoods={poplar:'#c2b18b',acacia:'#b76c48',birch:'#cfc395',cherry:'#c9949a',dark_oak:'#503b28',jungle:'#ab8258',mangrove:'#874b43',oak:'#aa8754',pale_oak:'#d3cbbd',spruce:'#745638',bamboo:'#c2af55',crimson:'#883b62',warped:'#367f7e'};
function mcStyle(n){let color='#858987',pattern='stone',cls='stone',shape='cube',light=0;let wood=Object.keys(mcWoods).sort((a,b)=>b.length-a.length).find(k=>n.startsWith(k+'_')||n.startsWith('stripped_'+k+'_'));let dye=Object.keys(mcDyes).sort((a,b)=>b.length-a.length).find(k=>n.startsWith(k+'_')&&/wool|concrete|terracotta|glass|carpet|bed|banner|candle|shulker/.test(n));
 if(wood){color=mcWoods[wood];pattern=/log|wood|stem|hyphae/.test(n)?'bark':'plank';cls='wood';}
 if(/dirt|mud|soil|podzol|farmland|mycelium/.test(n)){color='#856249';pattern='grain';cls='grass';}if(/sand|gravel/.test(n)){color=n.includes('red_sand')?'#b76c3d':'#cbb88e';pattern='grain';cls='sand';}if(/deepslate|blackstone|basalt|obsidian|netherite|coal_block/.test(n))color='#41444b';if(/granite|netherrack|nether_brick/.test(n))color='#88504d';if(/diorite|calcite|quartz|bone_block|snow/.test(n))color='#dedbd1';if(/end_stone/.test(n))color='#d9d5a0';if(/purpur|amethyst/.test(n))color='#9e79bb';if(/prismarine|sculk/.test(n))color=n.includes('sculk')?'#17494c':'#598f86';if(/moss|leaves|grass|vine|fern|sapling|roots|bush|propagule|kelp/.test(n)&&!n.includes('dirt')){color=n.includes('cherry')?'#d18da8':n.includes('pale')?'#9ca69a':'#668943';pattern='grain';cls='leaf';}if(/brick|tiles/.test(n))pattern='brick';if(/copper|lightning_rod/.test(n)){color=n.includes('oxidized')?'#408f86':n.includes('weathered')?'#569a88':n.includes('exposed')?'#a78f70':'#bf7957';pattern='metal';}if(/iron_block|iron_bars|iron_chain|iron_door|iron_trapdoor/.test(n)){color='#c8cbca';pattern='metal';}if(/gold_block|raw_gold/.test(n)){color='#e5bc43';pattern='metal';}if(/diamond_block/.test(n)){color='#59d9ce';pattern='metal';}if(/emerald_block/.test(n)){color='#36b96a';pattern='metal';}if(/lapis_block/.test(n))color='#355ba6';if(/redstone_block/.test(n))color='#b32e2e';if(/ore$/.test(n))pattern='ore';if(/ice|glass/.test(n)){color=n.includes('blue_ice')?'#7099e8':n.includes('packed')?'#a5bfe5':'#9ecbd8';pattern=/glass/.test(n)?'glass':'grain';cls='glass';}if(dye){color=mcDyes[dye];pattern=/glass/.test(n)?'glass':/wool|carpet|banner|bed/.test(n)?'cloth':'grain';}if(/lantern|froglight|shroomlight|beacon|magma_block|jack_o_lantern|redstone_lamp|lava|fire$/.test(n)){light=12;color=n.includes('soul')?'#74bddd':'#eab34d';pattern='lamp';}if(/torch/.test(n)&&!n.includes('flower')){light=12;shape='post';color=n.includes('soul')?'#72bfd8':'#e5aa51';}if(/_slab$/.test(n))shape='slab';else if(/_stairs$/.test(n))shape='stair';else if(/fence|_wall$/.test(n))shape='fence';else if(/pane|_bars$|_door$|ladder|_sign$|banner$/.test(n)&&!n.includes('trapdoor'))shape='pane';else if(/carpet|rail$|pressure_plate|redstone_wire|tripwire$|moss_carpet|leaf_litter|snow$|trapdoor|lily_pad/.test(n))shape='flat';else if(/flower|tulip|sapling|fungus|mushroom$|grass$|fern$|roots$|vine|bush$|seagrass|wheat|carrots|potatoes|beetroots|poppy|dandelion|orchid|allium|bluet|daisy|lilac|peony|sugar_cane|bamboo$|propagule/.test(n)&&!/_block$|_pot|potted_|_leaves/.test(n))shape='plant';else if(/candle|chain$|rod$|amethyst_bud|pointed_dripstone/.test(n))shape='post';else if(/bed$|cake|chest$|anvil|enchanting_table|stonecutter|flower_pot|potted_|egg$/.test(n))shape='low';if(/^(ice_crystal|icicle)$/.test(n)){shape='post';color='#9ec8ed';pattern='metal';if(n==='ice_crystal')light=8;}if(/bookshelf/.test(n)){pattern='books';color='#a48051';cls='wood';}if(/crafting_table|furnace|smoker|dispenser|dropper|observer|crafter|jukebox|note_block|tnt/.test(n)){pattern='machine';if(n==='tnt')color='#c64f46';}return {color,pattern,cls,shape,light};}
for(let j=0;j<MC_NAMES.length;j++){const name=MC_NAMES[j];if(name in mcExisting){MC_IDS[name]=mcExisting[name];continue;}const id=200+j,style=mcStyle(name),side=32+MC_TILES.length;MC_TILES.push({...style,name,face:'side'});let top=side;if(style.pattern==='bark'||style.pattern==='machine'||style.pattern==='books'){top=32+MC_TILES.length;MC_TILES.push({...style,name,face:'top'});}REG[id]={name:mcPretty(name),mc:name,tiles:[top,side,top],solid:!['plant','flat','post'].includes(style.shape)&&!['lava','fire','soul_fire','bubble_column','light','structure_void'].includes(name),shape:style.shape,cls:style.cls,hard:style.cls==='stone'?1.2:.5,light:style.light,transparent:style.pattern==='glass'||name.includes('leaves')};if(style.shape==='plant')REG[id].kind='cross';if(name==='lava'){REG[id].light=15;}MC_IDS[name]=id;}
for(const [name,id] of Object.entries(mcExisting))if(id)REG[id].mc=name;
for(const n of ['ladder','cobweb']){const r=REG[MC_IDS[n]];if(r){r.solid=false;r.transparent=true;if(n==='cobweb'){r.kind='cross';r.shape='plant';}}}

// Utility blocks need independent front, side, top and bottom art.
for(const name of ['crafting_table','furnace','blast_furnace','smoker','tnt','chest','trapped_chest','barrel','dispenser','dropper','observer','loom','cartography_table','fletching_table','smithing_table','jukebox','note_block','melon','pumpkin','carved_pumpkin','jack_o_lantern','hay_block','bookshelf','chiseled_bookshelf']){const R=REG[MC_IDS[name]];if(!R)continue;const style=mcStyle(name);const faces=[R.tiles[1],R.tiles[1],R.tiles[0],R.tiles[2],R.tiles[1],R.tiles[1]];for(const [i,face] of [[2,'top'],[3,'bottom'],[5,'front']]){faces[i]=32+MC_TILES.length;MC_TILES.push({...style,name,face,utility:true});}R.faces=faces;R.tiles=[faces[2],faces[0],faces[3]];}

const MC_ATLAS_COLS=64;
const faceTile=(R,i)=>{if(R.axis==='x'){if(i<2)return R.faces?.[2]??R.tiles[0];if(i===2||i===3)return R.faces?.[0]??R.tiles[1];}if(R.axis==='z'){if(i>=4)return R.faces?.[2]??R.tiles[0];if(i===2||i===3)return R.faces?.[4]??R.tiles[1];}return R.faces?.[i]??R.tiles[i===2?0:i===3?2:1];};
function paintCatalogTile(ctx,style,t){if(style.pattern==='crop'){ctx.clearRect(0,0,16,16);const mature=style.age===style.stages-1,height=3+Math.round(12*style.age/(style.stages-1)),r=mulberry(t*31+17);for(let i=0;i<5;i++){const x=1+i*3,h=Math.max(2,height-Math.floor(r()*3));ctx.fillStyle=mature&&style.name==='wheat'?'#bd983c':'#3f842d';ctx.fillRect(x,16-h,1,h);ctx.fillStyle=mature&&style.name==='wheat'?'#e2bc63':'#70b447';for(let y=17-h;y<15;y+=3){ctx.fillRect(x-1,y,3,1);if(mature&&style.name==='wheat')ctx.fillRect(x-1,y-1,3,1);}if(mature&&style.name!=='wheat'){ctx.fillStyle=style.name==='carrots'?'#dc762a':style.name==='beetroots'?'#9f3649':'#a98c55';ctx.fillRect(x-1,13,3,3);}}return;}if(style.utility){const n=style.name,f=style.face;const rr=mulberry(t*7151+22);function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}function noise(c,d){const a=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));for(let y=0;y<16;y++)for(let x=0;x<16;x++){let k=(rr()-.5)*d;rect('rgb('+a.map(v=>clamp(Math.round(v+k),0,255)).join(',')+')',x,y,1,1)}}if(n==='tnt'){noise('#bd4037',20);rect('#e2dbca',0,5,16,6);rect('#3b2b29',3,7,2,4);rect('#3b2b29',2,6,4,1);rect('#3b2b29',7,7,1,4);rect('#3b2b29',9,8,1,3);rect('#3b2b29',8,8,1,1);rect('#3b2b29',11,6,4,1);rect('#3b2b29',12,7,2,4);if(f==='top'||f==='bottom'){noise('#b23b32',20);for(let i=1;i<16;i+=4)for(let j=1;j<16;j+=4){rect('#723129',i,j,2,2);rect('#e17b61',i,j,1,1)}}return;}if(/furnace|smoker|dispenser|dropper|observer/.test(n)){noise('#858583',26);rect('#575855',1,1,14,1);rect('#b4b4af',0,0,16,1);if(f==='front'){rect('#41423f',3,3,10,4);rect('#252725',4,4,8,2);rect('#41423f',3,9,10,5);rect('#1f211f',4,10,8,3);}else if(f==='top'){rect('#666763',2,2,12,12);rect('#a2a39e',3,3,10,10);}return;}if(n==='crafting_table'){noise('#a17a47',18);rect('#593e25',0,0,16,2);rect('#593e25',0,14,16,2);if(f==='top'){rect('#cba36b',2,2,12,12);for(let k of [5,10]){rect('#775134',k,2,1,12);rect('#775134',2,k,12,1);}}else if(f==='front'){rect('#dbbc80',3,3,10,11);rect('#775132',5,4,2,8);rect('#5b5c59',4,3,4,3);rect('#775132',10,7,2,6);}return;}if(/chest|barrel/.test(n)){noise('#9b703e',18);for(let k of [0,7,15])rect('#49341f',0,k,16,1);if(f==='front'){rect('#dfc58b',7,6,2,4);rect('#716346',7,9,2,1);}if(f==='top'){rect('#54391f',1,1,14,1);rect('#54391f',1,14,14,1);rect('#54391f',1,1,1,14);rect('#54391f',14,1,1,14);}return;} }const {color,pattern,face,name}=style,r=mulberry(t*7919+41);const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));const mix=(d)=>'rgb('+rgb.map(v=>clamp(v+d,0,255)|0).join(',')+')';ctx.fillStyle=color;ctx.fillRect(0,0,16,16);if(style.shape==='plant'){ctx.clearRect(0,0,16,16);for(let i=0;i<7;i++){const x=2+Math.floor(r()*12),h=3+Math.floor(r()*12);ctx.fillStyle=mix(r()*45-15);ctx.fillRect(x,16-h,1,h);if(name.match(/flower|tulip|orchid|poppy|daisy|allium/)){ctx.fillStyle=name.includes('blue')?'#87bcff':name.includes('red')?'#e55162':'#e8b9cc';ctx.fillRect(x-1,15-h,3,3);}}return;}
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){let v=(r()-.5)*(pattern==='metal'?13:35);if(pattern==='plank')v+=(y%4===3?-35:Math.sin(x*.65+y)*9);if(pattern==='bark')v+=face==='top'?(Math.floor(Math.hypot(x-7.5,y-7.5))%2?20:-16):Math.sin(x*1.7)*24;if(pattern==='brick')v+=(y%4===3||((x+((y>>2)%2)*4)%8===7)?-42:8);if(pattern==='cloth')v+=((x+y)%2)*9;if(pattern==='metal')v+=(x===0||y===0?26:x===15||y===15?-28:0);if(pattern==='lamp')v+=Math.sin(x*1.3+y*.8)*24;ctx.fillStyle=mix(v);ctx.fillRect(x,y,1,1);}
 if(pattern==='ore'){const ore=name.includes('diamond')?'#62e5da':name.includes('emerald')?'#46df76':name.includes('gold')?'#e9c54d':name.includes('redstone')?'#de4543':name.includes('lapis')?'#476cdb':name.includes('copper')?'#cf8654':name.includes('coal')?'#292a2b':'#c2a88e';ctx.fillStyle=ore;for(let i=0;i<6;i++)ctx.fillRect(1+Math.floor(r()*13),1+Math.floor(r()*13),2,2);}
 if(pattern==='glass'){ctx.clearRect(1,1,14,14);ctx.globalAlpha=.7;ctx.fillStyle=color;ctx.fillRect(3,3,1,6);ctx.fillRect(4,3,4,1);ctx.globalAlpha=1;}
 if(pattern==='machine'){ctx.fillStyle=mix(-45);ctx.fillRect(2,2,12,12);ctx.fillStyle=mix(35);ctx.fillRect(3,3,10,face==='top'?10:3);if(face==='side'){ctx.fillStyle='#333638';ctx.fillRect(4,8,8,5);}}
 if(pattern==='books'&&face==='side'){ctx.fillStyle='#4e3625';ctx.fillRect(0,1,16,14);for(let y of [2,9])for(let x=1;x<15;x+=3){ctx.fillStyle=['#a44642','#456f8a','#b7a35a','#6c9a63'][Math.floor(r()*4)];ctx.fillRect(x,y,2,5);}}
 if(pattern==='books'&&face==='top'){ctx.fillStyle=mix(-30);ctx.fillRect(0,7,16,1);}
}
// Original pixel-art material pass. The Java resource pack importer remains separate.
function expeditionTile(ctx,style,t){
 const n=style.name||'',f=style.face||'side',r=mulberry(t*11213+901),p=style.pattern;
 const rect=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const rgb=[1,3,5].map(i=>parseInt((style.color||'#777777').slice(i,i+2),16));
 const shade=d=>'rgb('+rgb.map(v=>clamp(Math.round(v+d),0,255)).join(',')+')';
 if(style.utility||p==='crop'||p==='glass')return;
 if(n==='ladder'){ctx.clearRect(0,0,16,16);for(const x of [2,12]){rect('#77502c',x,0,2,16);rect('#c29a59',x,0,1,16);}for(let y=2;y<16;y+=4){rect('#94683a',2,y,12,2);rect('#d4b27a',3,y,10,1);}return;}
 if(n==='cobweb'){ctx.clearRect(0,0,16,16);for(let k=0;k<16;k++){rect('#dce5e9',k,k);rect('#b8c4cf',15-k,k);rect('#d8e3e8',7,k);rect('#c7d3db',k,7);}for(let q of [3,11]){rect('#b8c4cf',q,3,1,9);rect('#dce5e9',3,q,9,1);}return;}
 if(n.includes('leaves')){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=r();if(v<.12)ctx.clearRect(x,y,1,1);else rect(shade(v<.34?-32:v>.8?28:0),x,y);}return;}
 if(style.shape==='plant'){if(/kelp|vine|seagrass/.test(n)){ctx.clearRect(0,0,16,16);for(let k=0;k<5;k++){const x=2+k*3,h=6+Math.floor(r()*10);for(let y=16-h;y<16;y++){const xx=clamp(x+Math.round(Math.sin(y*.7+k)),0,15);rect(shade(-18+k*7),xx,y,2,1);if(y%3===0)rect(shade(24),Math.max(0,xx-1),y,1,1);}}}return;}
 if(/^(ice|packed_ice|blue_ice|frosted_ice)$/.test(n)){for(let k=0;k<7;k++){let x=Math.floor(r()*16),y=Math.floor(r()*16);for(let j=0;j<5;j++){rect(shade(k%2?42:-30),(x+j)%16,(y+j*2)%16);}}return;}
 if(n==='honey_block'||n==='slime_block'){const honey=n==='honey_block';rect(honey?'#dc9226':'#68aa47',0,0,16,16);rect(honey?'#f4c452':'#93d46b',1,1,14,14);for(let k=0;k<14;k++)rect(honey?'#ffdf88':'#c0ec9c',1+Math.floor(r()*13),1+Math.floor(r()*13),2,1);rect(honey?'#fff0ae':'#d6f8be',2,2,10,1);return;}
 if(n==='soul_sand'||n==='soul_soil'){rect('#534134',0,0,16,16);for(let k=0;k<16;k++)rect(shade(-24+r()*35),Math.floor(r()*15),Math.floor(r()*15),2,2);for(const [x,y] of [[2,2],[9,8]]){rect('#372c27',x,y,5,5);rect('#8c7360',x+1,y+1);rect('#8c7360',x+3,y+1);rect('#8c7360',x+2,y+3);}return;}
 if(n==='magma_block'){rect('#402b23',0,0,16,16);for(let k=0;k<12;k++){const x=Math.floor(r()*16),y=Math.floor(r()*16);rect('#a7441e',x,y,3,2);rect('#f3942d',x,y,2,1);}return;}
 if(n==='clay'||n==='gravel'||n==='mud'){const c=n==='clay'?'#9ca8b6':n==='mud'?'#51443c':'#807b76';rect(c,0,0,16,16);for(let k=0;k<42;k++){const x=Math.floor(r()*16),y=Math.floor(r()*16);rect(n==='clay'?(k%2?'#b3bbc7':'#818f9e'):n==='mud'?(k%2?'#68564a':'#3f3431'):(k%2?'#a19a93':'#575653'),x,y,1+Math.floor(r()*2),1);}return;}
 if(p==='plank'){for(let y=0;y<16;y+=4){rect(shade(24),0,y,16,1);rect(shade(-43),0,y+3,16,1);const x=(Math.floor(y/4)%2?4:11);rect(shade(-30),x,y+1,1,2);for(let k=0;k<4;k++)rect(shade(k%2?-15:13),Math.floor(r()*13),y+1+Math.floor(r()*2),3,1);}return;}
 if(p==='bark'&&f!=='top'){for(let k=0;k<9;k++){const x=Math.floor(r()*16),y=Math.floor(r()*13);rect(shade(k%2?-26:18),x,y,1,3+Math.floor(r()*4));}return;}
 if(p==='brick'){for(let y=0;y<16;y+=4){rect(shade(24),0,y,16,1);for(let x=(y%8?3:7);x<16;x+=8)rect(shade(-33),x,y,1,4);}return;}
 if(p==='cloth'){for(let y=0;y<16;y+=2)for(let x=0;x<16;x+=2){rect(shade(16),x,y);rect(shade(-12),x+1,y+1);}return;}
 if(p==='metal'){rect(shade(36),0,0,16,1);rect(shade(-30),0,15,16,1);rect(shade(18),0,0,1,16);rect(shade(-24),15,0,1,16);for(const [x,y] of [[2,2],[13,2],[2,13],[13,13]])rect(shade(-25),x,y);return;}
 if(p==='ore')return;
 if(p==='stone'||p==='grain'){for(let k=0;k<16;k++){const x=Math.floor(r()*16),y=Math.floor(r()*16);rect(shade(k%2?-16:18),x,y,1+(r()<.35?1:0),1);} }
}
function mcAtlas(src){const N=32,W=MC_ATLAS_COLS*N,base=cnv(W,W),ctx=base.getContext('2d');const small=src.getContext('2d',{willReadFrequently:true});for(let t=30;t<32;t++){const orig=t===30?3:10;small.drawImage(src,(orig%64)*16,Math.floor(orig/64)*16,16,16,(t%64)*16,Math.floor(t/64)*16,16,16);}for(let i=0;i<MC_TILES.length;i++){const t=i+32;small.save();small.translate(t%64*16,Math.floor(t/64)*16);small.beginPath();small.rect(0,0,16,16);small.clip();paintCatalogTile(small,MC_TILES[i],t);expeditionTile(small,MC_TILES[i],t);small.restore();}ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,W,W);for(let t=0;t<32+MC_TILES.length;t++){const x=t%64*N,y=Math.floor(t/64)*N;UVT[t]=[(x+.7)/W,1-(y+N-.7)/W,(x+N-.7)/W,1-(y+.7)/W];if(t>=30){const p=small.getImageData(t%64*16,Math.floor(t/64)*16,16,16).data;let a=[0,0,0],k=0;for(let j=0;j<p.length;j+=4)if(p[j+3]>40){for(let i=0;i<3;i++)a[i]+=p[j+i];k++;}tileAvg[t]=a.map(v=>k?v/k/255:.5);}}const tex=new THREE.CanvasTexture(base);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.anisotropy=1;horizonBump=null;return tex;}
function mcBoxes(shape){if(shape==='farmland')return [[0,0,0,1,.9375,1]];if(shape?.startsWith('stair_')){const [,f,t]=shape.split('_').map((v,i)=>i?Number(v):v),a=t?.5:0,b=t?0:.5;let top=f===0?[0,b,.5,1,b+.5,1]:f===1?[.5,b,0,1,b+.5,1]:f===2?[0,b,0,1,b+.5,.5]:[0,b,0,.5,b+.5,1];return [[0,a,0,1,a+.5,1],top];}if(/^door_[0-3]$/.test(shape||'')){let f=Number(shape.at(-1));return [f===0?[0,0,0,1,1,.1875]:f===1?[0,0,0,.1875,1,1]:f===2?[0,0,.8125,1,1,1]:[.8125,0,0,1,1,1]];}if(shape==='slab_top')return [[0,.5,0,1,1,1]];return shape==='door_closed'?[[0,0,0,1,1,.1875]]:shape==='door_open'?[[0,0,0,.1875,1,1]]:shape==='trap_closed'?[[0,0,0,1,.1875,1]]:shape==='gate_closed'?[[0,0,.375,1,1,.625]]:shape==='gate_open'?[[0,0,.375,.16,1,.625],[.84,0,.375,1,1,.625]]:shape==='lever_off'?[[.25,0,.25,.75,.15,.75],[.42,.15,.28,.58,.65,.46]]:shape==='lever_on'?[[.25,0,.25,.75,.15,.75],[.42,.15,.54,.58,.65,.72]]:shape==='wire'?[[.05,0,.05,.95,.025,.95]]:shape==='slab'?[[0,0,0,1,.5,1]]:shape==='stair'?[[0,0,0,1,.5,1],[0,.5,.5,1,1,1]]:shape==='flat'?[[0,0,0,1,.075,1]]:shape==='pane'?[[.43,0,0,.57,1,1]]:shape==='fence'?[[.35,0,.35,.65,1,.65],[0,.4,.43,1,.57,.57],[.43,.7,0,.57,.87,1]]:shape==='post'?[[.38,0,.38,.62,.8,.62]]:shape==='low'?[[.08,0,.08,.92,.65,.92]]:null;}
function mcEmitShape(T,x,y,z,R,light=[1,0]){const boxes=mcBoxes(R.shape);if(!boxes)return;const ff={d:null,c:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],s:1};for(const b of boxes){const dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2];for(let fi=0;fi<6;fi++){const f=FACES[fi];ff.d=f.d;ff.s=f.s;for(let k=0;k<4;k++){const c=f.c[k],fc=ff.c[k];fc[0]=b[0]+c[0]*dx;fc[1]=b[1]+c[1]*dy;fc[2]=b[2]+c[2]*dz;}emitFace(T,x,y,z,ff,faceTile(R,fi),[f.s,f.s,f.s,f.s],false,light);}}}


const accountScope=k=>window.NexusAccount?.scope(k)||k;const JP_KEY=accountScope('voxelcraft.java.extra.v1');
let jpExtra=[];
function jpRegister(names){for(const name of names){if(typeof name!=='string'||!/^\w{1,100}$/.test(name)||Object.prototype.hasOwnProperty.call(MC_IDS,name)||jpExtra.length>=300)continue;const id=4000+jpExtra.length,style=mcStyle(name),side=32+MC_TILES.length;MC_TILES.push({...style,name,face:'side'});let top=side;if(['bark','machine','books'].includes(style.pattern)){top=32+MC_TILES.length;MC_TILES.push({...style,name,face:'top'});}REG[id]={name:mcPretty(name),mc:name,tiles:[top,side,top],shape:style.shape,solid:!['plant','flat','post'].includes(style.shape),cls:style.cls,hard:1,light:style.light,transparent:style.pattern==='glass'||name.includes('leaves')};if(style.shape==='plant')REG[id].kind='cross';MC_IDS[name]=id;jpExtra.push(name);}}
try{const saved=JSON.parse(window.OrbitStorage.getItem(JP_KEY)||'[]');if(Array.isArray(saved))jpRegister(saved);}catch(e){}
function blockMatches(id,query){let q=String(query).trim().toLowerCase().replace(/^minecraft:/,'').replace(/_/g,' ');return REG[id].name.toLowerCase().includes(q)||String(REG[id].mc||'').replace(/_/g,' ').includes(q);}

for(const [n,id] of [['deepslate_coal_ore',14],['deepslate_iron_ore',15],['deepslate_gold_ore',16],['deepslate_diamond_ore',17]]){const r=REG[MC_IDS[n]],b=REG[id];if(r){r.drop=b.drop||[[id,1]];r.xp=b.xp;r.hard=b.hard+.3;r.cls='stone';}}
const ARMOR_ITEMS={};let armorId=140;for(const [material,ingredient,values] of [['Iron',113,[2,6,5,2]],['Diamond',102,[3,8,6,3]]])for(const [i,slot] of ['helmet','chestplate','leggings','boots'].entries()){const id=armorId++;REG[id]={name:material+' '+slot[0].toUpperCase()+slot.slice(1),item:true,cls:'stone',armor:slot,defense:values[i],mc:material.toLowerCase()+'_'+slot};ARMOR_ITEMS[id]=ingredient;MC_IDS[REG[id].mc]=id;}
const BUCKET=4800,WATER_BUCKET=4801,LAVA_BUCKET=4802,FLINT_STEEL=4803;
for(const [id,name,mc] of [[BUCKET,'Bucket','bucket'],[WATER_BUCKET,'Water Bucket','water_bucket'],[LAVA_BUCKET,'Lava Bucket','lava_bucket'],[FLINT_STEEL,'Flint and Steel','flint_and_steel']]){REG[id]={name,mc,item:true,usable:true,cls:'stone'};MC_IDS[mc]=id;}
REG[19].fluid='water';REG[19].fluidLevel=0;REG[MC_IDS.lava].fluid='lava';REG[MC_IDS.lava].fluidLevel=0;REG[MC_IDS.lava].hard=Infinity;REG[MC_IDS.lava].solid=false;
for(const [start,source,kind] of [[5000,19,'water'],[5020,MC_IDS.lava,'lava']])for(let i=1;i<=7;i++)REG[start+i]={...REG[source],name:'Flowing '+kind,mc:undefined,fluid:kind,fluidLevel:i,hidden:true};
const itemArt=Object.create(null),extraItems=[];let nextItemId=6000;
function registerItem(n,props={}){const id=nextItemId++;if(MC_IDS[n]!==undefined)return MC_IDS[n];REG[id]={name:mcPretty(n),mc:n,item:true,cls:'stone',...props};MC_IDS[n]=id;return id;}
const baseItems={coal:100,gold_ingot:101,diamond:102,stick:103,sweet_berries:104,beef:105,cooked_beef:106,wooden_pickaxe:107,stone_pickaxe:108,iron_pickaxe:109,diamond_pickaxe:110,stone_axe:111,iron_sword:112,iron_ingot:113,stone_shovel:114,wooden_axe:115,iron_axe:116,diamond_axe:117,wooden_sword:118,stone_sword:119,diamond_sword:120,wooden_shovel:121,iron_shovel:122,diamond_shovel:123};for(const [n,id] of Object.entries(baseItems)){MC_IDS[n]=id;REG[id].mc=n;}
const materialIds={wooden:9,stone:4,iron:113,diamond:102,golden:101,copper:registerItem('copper_ingot'),netherite:registerItem('netherite_ingot')};
const materialStats={wooden:[2,59,1,4],stone:[4,131,2,5],copper:[5,190,2,5],iron:[6,250,3,6],golden:[12,32,1,4],diamond:[8,1561,4,7],netherite:[9,2031,4,8]};
for(const [m,[speed,durability,tier,attack]] of Object.entries(materialStats))for(const [tool,cls] of [['pickaxe','stone'],['axe','wood'],['shovel','grass'],['hoe','grass'],['sword',null]]){const name=m+'_'+tool,id=registerItem(name);Object.assign(REG[id],{durability,tier:tool==='pickaxe'?tier:0,material:m,weapon:tool==='sword'?attack:tool==='axe'?attack+1:undefined,tool:cls||undefined,power:speed,cls:m==='wooden'?'wood':'stone'});}
for(const n of 'leather chainmail golden copper netherite'.split(' ')){const pts={leather:[1,3,2,1],chainmail:[2,5,4,1],golden:[2,5,3,1],copper:[2,4,3,1],netherite:[3,8,6,3]}[n],mat=n==='leather'?registerItem('leather'):n==='golden'?101:n==='copper'?materialIds.copper:n==='netherite'?materialIds.netherite:0;for(const [i,slot] of ['helmet','chestplate','leggings','boots'].entries()){const id=registerItem(n+'_'+slot,{armor:slot,defense:pts[i],material:n});if(mat&&n!=='netherite')ARMOR_ITEMS[id]=mat;}}
registerItem('turtle_helmet',{armor:'helmet',defense:2,material:'turtle'});
const foods={apple:4,golden_apple:4,enchanted_golden_apple:4,bread:5,carrot:3,golden_carrot:6,potato:1,baked_potato:5,poisonous_potato:2,beetroot:1,beetroot_soup:6,mushroom_stew:6,rabbit_stew:10,suspicious_stew:6,melon_slice:2,chorus_fruit:4,cookie:2,pumpkin_pie:8,dried_kelp:1,glow_berries:2,porkchop:3,cooked_porkchop:8,chicken:2,cooked_chicken:6,mutton:2,cooked_mutton:6,rabbit:3,cooked_rabbit:5,cod:2,cooked_cod:5,salmon:2,cooked_salmon:6,tropical_fish:1,pufferfish:1,rotten_flesh:4,spider_eye:2,honey_bottle:6};for(const [n,v] of Object.entries(foods))registerItem(n,{food:v*5});
for(const n of ('flint string feather arrow spectral_arrow tipped_arrow bone bone_meal gunpowder paper book writable_book written_book enchanted_book experience_bottle glass_bottle potion splash_potion lingering_potion dragon_breath ender_pearl ender_eye blaze_rod blaze_powder ghast_tear magma_cream slime_ball nether_star emerald lapis_lazuli redstone quartz amethyst_shard raw_iron raw_gold raw_copper netherite_scrap iron_nugget gold_nugget copper_nugget charcoal clay_ball brick nether_brick resin_brick prismarine_shard prismarine_crystals shulker_shell phantom_membrane rabbit_hide rabbit_foot scute turtle_scute armadillo_scute nautilus_shell heart_of_the_sea echo_shard disc_fragment_5 breeze_rod wind_charge heavy_core fire_charge firework_rocket firework_star name_tag lead saddle fishing_rod carrot_on_a_stick warped_fungus_on_a_stick shears brush spyglass compass recovery_compass clock map filled_map bowl sugar wheat wheat_seeds beetroot_seeds melon_seeds pumpkin_seeds torchflower_seeds pitcher_pod egg blue_egg brown_egg snowball honeycomb ink_sac glow_ink_sac cocoa_beans milk_bucket powder_snow_bucket cod_bucket salmon_bucket tropical_fish_bucket pufferfish_bucket axolotl_bucket tadpole_bucket axolotl_spawn_egg elytra totem_of_undying shield bow crossbow trident mace bundle flower_pot item_frame glow_item_frame painting armor_stand end_crystal minecart chest_minecart furnace_minecart hopper_minecart tnt_minecart command_block_minecart knowledge_book debug_stick ominous_bottle trial_key ominous_trial_key dragon_egg netherite_upgrade_smithing_template').split(' '))registerItem(n);
if(REG[MC_IDS.elytra]){REG[MC_IDS.elytra].armor='chestplate';REG[MC_IDS.elytra].defense=0;}
for(const n of ['bow','crossbow','trident','mace','shield','snowball','egg','wind_charge']){const id=MC_IDS[n];if(id&&REG[id].item){REG[id].usable=true;REG[id].weapon=({trident:9,mace:6})[n]||undefined;REG[id].durability=({bow:384,crossbow:465,trident:250,mace:500,shield:336})[n];}}
for(const wood of Object.keys(mcWoods))for(const suffix of ['boat','chest_boat'])if(!['crimson','warped','bamboo','poplar'].includes(wood))registerItem(wood+'_'+suffix);registerItem('bamboo_raft');registerItem('bamboo_chest_raft');
for(const dye of Object.keys(mcDyes)){registerItem(dye+'_dye');registerItem(dye+'_bundle');}
for(const n of 'sentry dune coast wild ward eye vex tide snout rib spire wayfinder shaper silence raiser host flow bolt'.split(' '))registerItem(n+'_armor_trim_smithing_template');for(const n of '13 cat blocks chirp far mall mellohi stal strad ward 11 wait pigstep otherside 5 relic creator creator_music_box precipice tears lava_chicken'.split(' '))registerItem('music_disc_'+n);
for(const n of 'angler archer arms_up blade brewer burn danger explorer flow friend guster heart heart_break howl miner mourner plenty prize scrapes sheaf shelter skull snort'.split(' '))registerItem(n+'_pottery_sherd');
for(const n of MC_ENTITIES.filter(n=>/^(allay|armadillo|axolotl|bat|bee|blaze|bogged|breeze|camel|cat|cave_spider|chicken|cod|cow|creeper|dolphin|donkey|drowned|elder_guardian|enderman|endermite|evoker|fox|frog|frostbite|ghast|glow_squid|goat|guardian|hoglin|horse|husk|iron_golem|llama|magma_cube|mooshroom|mule|ocelot|panda|parrot|phantom|pig|piglin|piglin_brute|pillager|polar_bear|pufferfish|rabbit|ravager|salmon|sheep|shulker|silverfish|skeleton|skeleton_horse|slime|sniffer|snow_golem|spider|squid|stray|strider|tadpole|trader_llama|tropical_fish|turtle|vex|villager|vindicator|wandering_trader|warden|witch|wither|wither_skeleton|wolf|zoglin|zombie|zombie_horse|zombie_villager|zombified_piglin|nautilus|parched|happy_ghast|copper_golem|zombie_nautilus|camel_husk)$/.test(n)))registerItem(n+'_spawn_egg',{spawnEgg:n,usable:true});
// Unknown item definitions found in a local JAR are catalog entries; stable name mapping is stored in world exports.
function registerExtraItems(names){for(const n of names){if(typeof n!=='string'||!/^[a-z0-9_]{1,100}$/.test(n)||MC_IDS[n]!==undefined||extraItems.length>=1800)continue;const id=10000+extraItems.length;extraItems.push(n);REG[id]={name:mcPretty(n),mc:n,item:true,cls:'stone',referenceOnly:true};MC_IDS[n]=id;}}
try{const a=JSON.parse(window.OrbitStorage.getItem(accountScope('voxelcraft.java.items.v1'))||'[]');if(Array.isArray(a))registerExtraItems(a);}catch{}
// Persistent state variants occupy a reserved range. Base IDs remain unchanged.
// Ore drops are shared by base and deep variants; retain existing block/item IDs.
const oreHarvest={coal:1,copper:2,iron:2,gold:3,lapis:2,redstone:3,diamond:3,emerald:3};
for(const [ore,drop,count] of [['coal','coal',1],['copper','raw_copper',2],['iron','raw_iron',1],['gold','raw_gold',1],['lapis','lapis_lazuli',5],['redstone','redstone',4],['diamond','diamond',1],['emerald','emerald',1]])for(const prefix of ['', 'deepslate_']){const r=REG[MC_IDS[prefix+ore+'_ore']];if(r&&MC_IDS[drop]){r.drop=[[MC_IDS[drop],count]];r.hard=prefix?4.5:3;r.cls='stone';r.requiredTier=oreHarvest[ore];}}
const openBlocks=new Map(),closedBlocks=new Map(),noteStates=[],noteIndex=new Map();let stateID=5200;
function stateVariant(base,patch){const id=stateID++;REG[id]={...REG[base],...patch,hidden:true,drop:patch.drop||[[base,1]],baseState:base};return id;}
for(const n of MC_NAMES.filter(n=>/_(door|trapdoor|fence_gate)$/.test(n)&&!/^iron_|^copper_|^exposed_copper_|^weathered_copper_|^oxidized_copper_|^waxed_/.test(n))){const id=MC_IDS[n];if(!id||REG[id].item)continue;const r=REG[id];r.kind=undefined;r.shape=n.endsWith('_trapdoor')?'trap_closed':n.endsWith('_fence_gate')?'gate_closed':'door_closed';r.solid=true;const o=stateVariant(id,{name:r.name+' (open)',shape:n.endsWith('_trapdoor')?'door_closed':n.endsWith('_fence_gate')?'gate_open':'door_open',solid:true});openBlocks.set(id,o);closedBlocks.set(o,id);}
const LEVER=MC_IDS.lever,LAMP=MC_IDS.redstone_lamp,WIRE=MC_IDS.redstone_wire,REDSTONE_BLOCK=MC_IDS.redstone_block,NOTE=MC_IDS.note_block;
let LEVER_ON=0,LAMP_ON=0,WIRE_ON=0;if(LEVER){REG[LEVER].shape='lever_off';REG[LEVER].solid=false;REG[LEVER].kind=undefined;LEVER_ON=stateVariant(LEVER,{shape:'lever_on',name:'Lever (on)'});}if(LAMP){REG[LAMP].light=0;LAMP_ON=stateVariant(LAMP,{light:15,name:'Redstone lamp (lit)',tiles:REG[13].tiles.slice(),faces:undefined});}if(WIRE){REG[WIRE].shape='wire';REG[WIRE].kind=undefined;REG[WIRE].solid=false;REG[WIRE].drop=[[MC_IDS.redstone,1]];WIRE_ON=stateVariant(WIRE,{name:'Powered redstone dust',tiles:REG[MC_IDS.redstone_block]?.tiles||REG[13].tiles,faces:undefined,light:3,drop:[[MC_IDS.redstone,1]]});}if(NOTE){noteStates.push(NOTE);noteIndex.set(NOTE,0);for(let i=1;i<=24;i++){let id=stateVariant(NOTE,{name:'Note block · pitch '+i});noteStates.push(id);noteIndex.set(id,i);}}
const placementStates=new Map(),doorPairs=new Map();
// Each existing block ID reserves its own 16 state slots above 16000. Only built-in block IDs are supported.
function orientationVariant(base,index,patch){const id=16000+base*16+index;if(id>65535||REG[id])throw Error('State ID collision');REG[id]={...REG[base],...patch,hidden:true,baseState:base,drop:patch.drop||[[base,1]]};return id;}
for(const n of MC_NAMES){const base=MC_IDS[n],r=REG[base];if(!base||!r||r.item||placementStates.has(base))continue;
 if(r.shape==='slab'){let top=orientationVariant(base,0,{shape:'slab_top',name:r.name+' (top)'}),double=orientationVariant(base,1,{shape:'cube',name:r.name+' (double)',drop:[[base,2]]});placementStates.set(base,{kind:'slab',top,double});}
 else if(r.shape==='stair'){let a=[];for(let f=0;f<4;f++)for(let t=0;t<2;t++)a.push(orientationVariant(base,f*2+t,{shape:'stair_'+f+'_'+t,name:r.name+(t?' (upside-down)':'')}));placementStates.set(base,{kind:'stair',states:a});}
 else if(/_(log|stem)$/.test(n)){let a=orientationVariant(base,0,{axis:'x',name:r.name+' (east/west)'}),b=orientationVariant(base,1,{axis:'z',name:r.name+' (north/south)'});placementStates.set(base,{kind:'log',x:a,z:b});}
 else if(n.endsWith('_door')&&openBlocks.has(base)){let closed=[],opened=[],upperClosed=[],upperOpened=[];for(let f=0;f<4;f++){let c=orientationVariant(base,f*4,{shape:'door_'+f,name:r.name,doorPart:'lower'}),o=orientationVariant(base,f*4+1,{shape:'door_'+((f+1)%4),name:r.name+' (open)',doorPart:'lower'}),uc=orientationVariant(base,f*4+2,{shape:'door_'+f,name:r.name+' (upper)',doorPart:'upper',drop:[]}),uo=orientationVariant(base,f*4+3,{shape:'door_'+((f+1)%4),name:r.name+' (open upper)',doorPart:'upper',drop:[]});closed.push(c);opened.push(o);upperClosed.push(uc);upperOpened.push(uo);openBlocks.set(c,o);openBlocks.set(uc,uo);closedBlocks.set(o,c);closedBlocks.set(uo,uc);doorPairs.set(c,uc);doorPairs.set(o,uo);doorPairs.set(uc,c);doorPairs.set(uo,o);}
 placementStates.set(base,{kind:'door',closed,upperClosed});}
}
function playerIntersectsBlock(x,y,z,id){if(!isSolid(id))return false;return (mcBoxes(REG[id]?.shape)||[[0,0,0,1,1,1]]).some(b=>P.pos.x+.3>x+b[0]+.001&&P.pos.x-.3<x+b[3]-.001&&P.pos.y+P.height>y+b[1]+.001&&P.pos.y<y+b[4]-.001&&P.pos.z+.3>z+b[2]+.001&&P.pos.z-.3<z+b[5]-.001);}
function orientedPlacement(id,hit,o,d){let st=placementStates.get(id);if(!st)return id;const high=hit.ny<0||(hit.ny===0&&o.y+d.y*hit.t-hit.y>.5),facing=((Math.round(P.yaw/(Math.PI/2))%4)+4)%4;if(st.kind==='slab')return high?st.top:id;if(st.kind==='stair')return st.states[facing*2+(high?1:0)];if(st.kind==='log')return hit.nx?st.x:hit.nz?st.z:id;if(st.kind==='door')return st.closed[facing];return id;}
const circuitQueue=new Map();let circuitBusy=false;const circuitDirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function circuitWire(id){return !!WIRE&&(id===WIRE||id===WIRE_ON)}function circuitLamp(id){return !!LAMP&&(id===LAMP||id===LAMP_ON)}function circuitPower(id){return id===LEVER_ON&&LEVER_ON!==0||id===REDSTONE_BLOCK&&REDSTONE_BLOCK!==0;}
function circuitRelevant(id){return circuitWire(id)||circuitLamp(id)||circuitPower(id)||id===LEVER;}
function circuitWake(x,y,z){if(circuitBusy)return;for(const [a,b,c] of [[0,0,0],...circuitDirs]){let p=[x+a,y+b,z+c];if(fluidLoaded(...p)&&circuitQueue.size<4096)circuitQueue.set(p.join(','),p);}}
function circuitTick(){if(!circuitQueue.size||!WIRE||!LAMP)return;let starts=[...circuitQueue.values()].slice(0,48);for(const p of starts)circuitQueue.delete(p.join(','));let seen=new Set(),lamps=new Map();circuitBusy=true;try{for(const p of starts){let id=peekBlock(...p),key=p.join(',');if(circuitLamp(id))lamps.set(key,p);if(!circuitWire(id)||seen.has(key))continue;let wires=new Map([[key,p]]),q=[p],source=[];seen.add(key);for(let i=0;i<q.length&&q.length<1024;i++){let v=q[i],powered=false;for(const d of circuitDirs){let a=v.map((n,j)=>n+d[j]),k=a.join(',');if(!fluidLoaded(...a))continue;let id=peekBlock(...a);if(circuitPower(id))powered=true;if(circuitLamp(id))lamps.set(k,a);if(circuitWire(id)&&!seen.has(k)&&q.length<1024){seen.add(k);wires.set(k,a);q.push(a);}}if(powered)source.push([v,15]);}let strengths=new Map();for(const [v,n] of source)strengths.set(v.join(','),n);for(let i=0;i<source.length;i++){let [v,n]=source[i];if(n<=1)continue;for(const d of circuitDirs){let a=v.map((p,j)=>p+d[j]),k=a.join(',');if(wires.has(k)&&(strengths.get(k)||0)<n-1){strengths.set(k,n-1);source.push([a,n-1]);}}}for(const [k,p] of wires){let want=strengths.has(k)?WIRE_ON:WIRE;if(peekBlock(...p)!==want)setBlock(...p,want);}}
for(const p of lamps.values()){let on=circuitDirs.some(d=>{let id=peekBlock(...p.map((n,i)=>n+d[i]));return circuitPower(id)||id===WIRE_ON;});let want=on?LAMP_ON:LAMP;if(peekBlock(...p)!==want)setBlock(...p,want);}}finally{circuitBusy=false;}}
function stateInteract(h){const id=h.id;if(openBlocks.has(id)||closedBlocks.has(id)){const next=openBlocks.get(id)||closedBlocks.get(id),r=REG[id],dy=r.doorPart==='upper'?-1:1,other=doorPairs.get(id),otherNext=doorPairs.get(next);if(playerIntersectsBlock(h.x,h.y,h.z,next)||other&&peekBlock(h.x,h.y+dy,h.z)===other&&playerIntersectsBlock(h.x,h.y+dy,h.z,otherNext)){showHint('Move away from the door',1);return true;}if(setBlock(h.x,h.y,h.z,next)){if(other&&peekBlock(h.x,h.y+dy,h.z)===other)setBlock(h.x,h.y+dy,h.z,otherNext);S.place('wood');saveGame(false);}return true;}if(id===LEVER||id===LEVER_ON){setBlock(h.x,h.y,h.z,id===LEVER?LEVER_ON:LEVER);circuitWake(h.x,h.y,h.z);circuitTick();aTone(320,{dur:.08,vol:.12});saveGame(false);return true;}if(noteIndex.has(id)){let pitch=(noteIndex.get(id)+1)%25;setBlock(h.x,h.y,h.z,noteStates[pitch]);aInit();aResume();aTone(185*Math.pow(2,pitch/12),{dur:.3,type:'triangle',vol:.23});showHint('Note block · '+pitch+'/24',1);return true;}return false;}
function terrainTool(h,id){const r=REG[id],n=REG[h.id]?.mc||'';if(!r||CFG.mode!=='creative'&&!inv[id])return false;let dst=0;if(/_hoe$/.test(r.mc||'')&&['grass_block','dirt','coarse_dirt'].includes(n)&&!peekBlock(h.x,h.y+1,h.z))dst=MC_IDS.farmland;else if(/_shovel$/.test(r.mc||'')&&['grass_block','dirt','coarse_dirt','podzol','mycelium','rooted_dirt'].includes(n)&&!peekBlock(h.x,h.y+1,h.z))dst=MC_IDS.dirt_path;else if(/_axe$/.test(r.mc||'')&&!n.startsWith('stripped_')&&/_(log|wood|stem|hyphae)$/.test(n))dst=MC_IDS['stripped_'+n];if(!dst)return false;if(setBlock(h.x,h.y,h.z,dst)){useTool();S.place(r.cls||'wood');}return true;}
// Persistent crop stages use a reserved range, independent of imported catalog IDs.
const CROP_DEFS=[['wheat','wheat_seeds','wheat',8],['carrots','carrot','carrot',8],['potatoes','potato','potato',8],['beetroots','beetroot_seeds','beetroot',4]].map(([block,seed,food,stages],i)=>({block:MC_IDS[block],seed:MC_IDS[seed],food:MC_IDS[food],stages,start:13000+i*16,name:block}));
const cropBySeed=new Map(),cropByID=new Map();
for(const def of CROP_DEFS){if(!def.block||!def.seed||!def.food)continue;cropBySeed.set(def.seed,def);for(let age=0;age<def.stages;age++){const id=def.start+age;if(REG[id])throw Error('Crop ID collision');const tile=32+MC_TILES.length;MC_TILES.push({name:def.name,pattern:'crop',age,stages:def.stages});REG[id]={name:mcPretty(def.name)+' · '+(age+1)+'/'+def.stages,tiles:[tile,tile,tile],solid:false,kind:'cross',cls:'leaf',hard:.02,hidden:true,cropAge:age,cropType:def.name,drop:age===def.stages-1?[[def.food,def.seed===def.food?3:1],...(def.seed!==def.food?[[def.seed,2]]:[])]:[[def.seed,1]]};cropByID.set(id,def);}}
REG[MC_IDS.farmland].shape='farmland';REG[MC_IDS.farmland].drop=[[2,1]];
const activeCrops=new Map();let cropClock=0;
const CREATIVE_INV=Object.keys(REG).map(Number).filter(i=>i!==0&&!REG[i].hidden);
const isPlaceable=id=>!!REG[id]&&!REG[id].item&&!REG[id].hidden&&(!REG[id].fluid||CFG.mode==='creative');
const RECIPES=[
 {out:[9,4],ins:[[7,1]],name:'Oak Planks'},
 {out:[103,4],ins:[[9,2]],name:'Sticks'},
 {out:[22,4],ins:[[103,1],[100,1]],name:'Torches'},
 {out:[10,2],ins:[[5,2],[100,1]],name:'Glass (fire-sand)'},
 {out:[3,4],ins:[[4,4],[100,1]],name:'Stone (refired)'},
 {out:[12,4],ins:[[4,4]],name:'Stone Bricks'},
 {out:[13,1],ins:[[22,2],[101,1]],name:'Glowstone'},
 {out:[107,1],ins:[[9,3],[103,2]],name:'Wooden Pickaxe'},{out:[108,1],ins:[[4,3],[103,2]],name:'Stone Pickaxe'},
 {out:[113,2],ins:[[15,2],[100,1]],name:'Smelt Iron'},{out:[109,1],ins:[[113,3],[103,2]],name:'Iron Pickaxe'},
 {out:[110,1],ins:[[102,3],[103,2]],name:'Diamond Pickaxe'},{out:[111,1],ins:[[4,3],[103,2]],name:'Stone Axe'},
 {out:[112,1],ins:[[113,2],[103,1]],name:'Iron Sword'},{out:[114,1],ins:[[4,1],[103,2]],name:'Stone Shovel'},
 {out:[106,2],ins:[[105,2],[100,1]],name:'Cook Meat'},{out:[11,4],ins:[[2,4],[100,1]],name:'Fire Clay Bricks'}
];
RECIPES.push({out:[27,4],ins:[[3,4]],name:'Cut Slate'},{out:[28,4],ins:[[4,4],[8,2]],name:'Mossy Masonry'},{out:[29,4],ins:[[2,4]],name:'Rammed Earth'},{out:[30,1],ins:[[100,9]],name:'Compressed Charcoal'},{out:[100,9],ins:[[30,1]],name:'Unpack Charcoal'},{out:[100,2],ins:[[7,2],[100,1]],name:'Charcoal Kiln'},{out:[6,4],ins:[[5,4]],name:'Cut Sandstone'},{out:[22,8],ins:[[103,2],[100,2]],name:'Torch Bundle'});
for(const [id,n,material,sticks] of [[115,3,9,2],[116,3,113,2],[117,3,102,2],[118,2,9,1],[119,2,4,1],[120,2,102,1],[121,1,9,2],[122,1,113,2],[123,1,102,2]])RECIPES.push({out:[id,1],ins:[[material,n],[103,sticks]],name:REG[id].name});
RECIPES.push({out:[124,1],ins:[[104,3],[100,1]],name:'Berry Stew'},{out:[125,1],ins:[[106,1],[104,2]],name:'Hunter Meal'});
for(const [out,ins] of [['gravel',[[4,2]]],['smooth_stone',[[3,2],[100,1]]],['stone_slab',[[3,2]]],['stone_brick_stairs',[[12,3]]],['oak_stairs',[[9,3]]],['oak_slab',[[9,2]]],['oak_fence',[[9,2],[103,2]]],['oak_door',[[9,6]]],['chest',[[9,8]]],['crafting_table',[[9,4]]],['furnace',[[4,8]]],['glass_pane',[[10,2]]],['bookshelf',[[9,6]]],['iron_block',[[113,9]]],['diamond_block',[[102,9]]],['gold_block',[[101,9]]],['coal_block',[[100,9]]]])RECIPES.push({out:[MC_IDS[out],out.endsWith('slab')?4:1],ins,name:mcPretty(out)});
// Additional Deep Freeze crafting recipes (quantity-based crafting engine).
for(const [out,qty,ins] of [['packed_ice_bricks',4,[['packed_ice',4]]],['snow_bricks',4,[['snow_block',4]]],['polished_calcite',4,[['calcite',4]]],['polished_calcite_bricks',4,[['polished_calcite',4]]],['calcite_pillar',2,[['calcite',2]]],['chiseled_packed_ice',1,[['packed_ice_brick_slab',2]]]]){if(MC_IDS[out]&&ins.every(([n])=>MC_IDS[n]))RECIPES.push({out:[MC_IDS[out],qty],ins:ins.map(([n,c])=>[MC_IDS[n],c]),name:mcPretty(out)});}
for(const [b,p] of [['calcite','calcite'],['polished_calcite','polished_calcite'],['polished_calcite_bricks','polished_calcite_brick'],['snow_bricks','snow_brick'],['packed_ice_bricks','packed_ice_brick']])for(const [suf,qty,cost] of [['slab',6,3],['stairs',4,6],['wall',6,6]]){const id=MC_IDS[p+'_'+suf];if(id&&MC_IDS[b])RECIPES.push({out:[id,qty],ins:[[MC_IDS[b],cost]],name:mcPretty(p+'_'+suf)});}
if(MC_IDS.white_bed&&MC_IDS.white_wool)RECIPES.push({out:[MC_IDS.white_bed,1],ins:[[9,3],[MC_IDS.white_wool,3]],name:"White Bed"});
for(const [input,output] of [['copper_ore','copper_ingot'],['deepslate_copper_ore','copper_ingot'],['raw_copper','copper_ingot'],['raw_iron','iron_ingot'],['raw_gold','gold_ingot'],['ancient_debris','netherite_scrap'],['porkchop','cooked_porkchop'],['chicken','cooked_chicken'],['mutton','cooked_mutton'],['rabbit','cooked_rabbit'],['cod','cooked_cod'],['salmon','cooked_salmon'],['potato','baked_potato']])if(MC_IDS[input]&&MC_IDS[output])RECIPES.push({out:[MC_IDS[output],1],ins:[[MC_IDS[input],1],[100,1]],name:'Smelt '+mcPretty(input),furnace:true});
const GRID_RECIPES=[];
function gridRecipe(id,qty,pattern){if(id&&pattern.flat().every(n=>n===0||REG[n]))GRID_RECIPES.push({id,qty,pattern});}
const M=MC_IDS;const pat=(...rows)=>rows;
gridRecipe(9,4,pat([7]));gridRecipe(103,4,pat([9],[9]));gridRecipe(22,4,pat([100],[103]));gridRecipe(M.crafting_table,1,pat([9,9],[9,9]));
for(const [material,toolset] of [[9,[107,115,118,121]],[4,[108,111,119,114]],[113,[109,116,112,122]],[102,[110,117,120,123]]]){let [pick,axe,sword,shovel]=toolset;gridRecipe(pick,1,pat([material,material,material],[0,103,0],[0,103,0]));gridRecipe(axe,1,pat([material,material],[material,103],[0,103]));gridRecipe(sword,1,pat([material],[material],[103]));gridRecipe(shovel,1,pat([material],[103],[103]));}
gridRecipe(M.chest,1,pat([9,9,9],[9,0,9],[9,9,9]));gridRecipe(M.furnace,1,pat([4,4,4],[4,0,4],[4,4,4]));gridRecipe(12,4,pat([3,3],[3,3]));gridRecipe(6,1,pat([5,5],[5,5]));gridRecipe(M.oak_slab,6,pat([9,9,9]));gridRecipe(M.stone_slab,6,pat([3,3,3]));gridRecipe(M.oak_stairs,4,pat([9,0,0],[9,9,0],[9,9,9]));gridRecipe(M.oak_fence,3,pat([9,103,9],[9,103,9]));gridRecipe(M.oak_door,3,pat([9,9],[9,9],[9,9]));gridRecipe(M.glass_pane,16,pat([10,10,10],[10,10,10]));gridRecipe(M.white_bed,1,pat([M.white_wool,M.white_wool,M.white_wool],[9,9,9]));
for(const [id,ingredient] of Object.entries(ARMOR_ITEMS)){const n=REG[id].armor,m=ingredient;gridRecipe(+id,1,n==='helmet'?pat([m,m,m],[m,0,m]):n==='chestplate'?pat([m,0,m],[m,m,m],[m,m,m]):n==='leggings'?pat([m,m,m],[m,0,m],[m,0,m]):pat([m,0,m],[m,0,m]));}
for(const [name,ingredient] of [['iron_block',113],['gold_block',101],['diamond_block',102],['coal_block',100]]){gridRecipe(M[name],1,pat([ingredient,ingredient,ingredient],[ingredient,ingredient,ingredient],[ingredient,ingredient,ingredient]));gridRecipe(ingredient,9,pat([M[name]]));}
for(const [name,ingredient] of [['packed_ice_bricks','packed_ice'],['snow_bricks','snow_block'],['polished_calcite','calcite'],['polished_calcite_bricks','polished_calcite']])gridRecipe(M[name],4,pat([M[ingredient],M[ingredient]],[M[ingredient],M[ingredient]]));
gridRecipe(BUCKET,1,pat([113,0,113],[0,113,0]));
if(M.flint)gridRecipe(FLINT_STEEL,1,pat([113,0],[0,M.flint]));else gridRecipe(FLINT_STEEL,1,pat([113,100]));
// Distinct wood species and a selection of vanilla-style building recipes.
for(const wood of Object.keys(mcWoods)){const log=M[wood+'_log']||M[wood+'_stem'],pl=M[wood+'_planks'];if(!pl||!log)continue;gridRecipe(pl,4,pat([log]));gridRecipe(103,4,pat([pl],[pl]));gridRecipe(M[wood+'_slab'],6,pat([pl,pl,pl]));gridRecipe(M[wood+'_stairs'],4,pat([pl,0,0],[pl,pl,0],[pl,pl,pl]));gridRecipe(M[wood+'_fence'],3,pat([pl,103,pl],[pl,103,pl]));gridRecipe(M[wood+'_door'],3,pat([pl,pl],[pl,pl],[pl,pl]));gridRecipe(M[wood+'_trapdoor'],2,pat([pl,pl,pl],[pl,pl,pl]));gridRecipe(M.crafting_table,1,pat([pl,pl],[pl,pl]));gridRecipe(M.chest,1,pat([pl,pl,pl],[pl,0,pl],[pl,pl,pl]));}
for(const [base,prefix] of [['cobblestone','cobblestone'],['stone_bricks','stone_brick'],['sandstone','sandstone'],['deepslate_bricks','deepslate_brick'],['bricks','brick']]){let b=M[base];if(!b)continue;gridRecipe(M[prefix+'_slab'],6,pat([b,b,b]));gridRecipe(M[prefix+'_stairs'],4,pat([b,0,0],[b,b,0],[b,b,b]));gridRecipe(M[prefix+'_wall'],6,pat([b,b,b],[b,b,b]));}
for(const [m,mat] of Object.entries(materialIds)){if(m==='netherite')continue;for(const [t,shape] of [['pickaxe',pat([mat,mat,mat],[0,103,0],[0,103,0])],['axe',pat([mat,mat],[mat,103],[0,103])],['shovel',pat([mat],[103],[103])],['sword',pat([mat],[mat],[103])],['hoe',pat([mat,mat],[0,103],[0,103])]])gridRecipe(M[m+'_'+t],1,shape);}
gridRecipe(M.bow,1,pat([0,103,M.string],[103,0,M.string],[0,103,M.string]));gridRecipe(M.arrow,4,pat([M.flint],[103],[M.feather]));gridRecipe(M.shield,1,pat([9,113,9],[9,9,9],[0,9,0]));gridRecipe(M.crossbow,1,pat([103,113,103],[M.string,M.tripwire_hook,M.string],[0,103,0]));gridRecipe(M.bread,1,pat([M.wheat,M.wheat,M.wheat]));gridRecipe(M.shears,1,pat([0,113],[113,0]));gridRecipe(M.fishing_rod,1,pat([0,0,103],[0,103,M.string],[103,0,M.string]));gridRecipe(M.tnt,1,pat([M.gunpowder,5,M.gunpowder],[5,M.gunpowder,5],[M.gunpowder,5,M.gunpowder]));
gridRecipe(M.netherite_ingot,1,pat([M.netherite_scrap,101,M.netherite_scrap],[101,M.netherite_scrap,101],[M.netherite_scrap,101,0]));
// 28.4 built-in recipe book. Concrete ingredient variants, not official recipe-ID count.
const RECIPE_TARGET=1091;
const recipeKey=(p,shapeless=false)=>shapeless?'s:'+p.flat().filter(Boolean).sort((a,b)=>a-b).join(','):'p:'+([JSON.stringify(p),JSON.stringify(p.map(r=>[...r].reverse()))].sort()[0]);
const recipeKeys=new Set(),recipeMap=new Map();
function normalizePattern(p){let x=[],y=[];p.forEach((row,j)=>row.forEach((id,i)=>{if(id){x.push(i);y.push(j)}}));if(!x.length)return [];return p.slice(Math.min(...y),Math.max(...y)+1).map(r=>r.slice(Math.min(...x),Math.max(...x)+1));}
function addRecipe(id,qty,pattern,shapeless=false,source='builtin'){if(!REG[id]||id===0||!Number.isInteger(qty)||qty<1||qty>64||!pattern.length||pattern.length>3||pattern.some(r=>r.length<1||r.length>3||r.length!==pattern[0].length||r.some(v=>v!==0&&!REG[v])))return false;pattern=normalizePattern(pattern);if(!pattern.length)return false;let k=recipeKey(pattern,shapeless);if(recipeKeys.has(k))return false;recipeKeys.add(k);const rec={id,qty,pattern,shapeless,source};GRID_RECIPES.push(rec);recipeMap.set(k,rec);return true;}
const prevGrid=GRID_RECIPES.splice(0);for(const r of prevGrid)addRecipe(r.id,r.qty,r.pattern);
function named(out,qty,p,sl=false){if(GRID_RECIPES.length>=RECIPE_TARGET)return;const a=p.map(r=>r.map(v=>v===0?0:MC_IDS[v]));if(a.some(r=>r.some(v=>v===undefined)))return;addRecipe(MC_IDS[out],qty,a,sl);}
const sq=(v)=>[[v,v],[v,v]],ring=v=>[[v,v,v],[v,0,v],[v,v,v]],nine=v=>[[v,v,v],[v,v,v],[v,v,v]];
const shapeless=(out,qty,...a)=>{if(a.length>9)return;let w=Math.min(3,a.length),p=[];for(let i=0;i<a.length;i+=w){let r=a.slice(i,i+w);while(r.length<w)r.push(0);p.push(r)}named(out,qty,p,true)};
const woods=Object.keys(mcWoods).filter(w=>MC_IDS[w+'_planks']);
for(const w of woods){let p=w+'_planks',l=w+'_log',s=w+'_stem',wood=w+'_wood';for(const b of [l,s,wood,w+'_hyphae','stripped_'+l,'stripped_'+s,'stripped_'+wood,'stripped_'+w+'_hyphae'])named(p,4,[[b]]);named(wood,3,sq(l));named(w+'_hyphae',3,sq(s));named('stripped_'+wood,3,sq('stripped_'+l));named('stripped_'+w+'_hyphae',3,sq('stripped_'+s));named(w+'_button',1,[[p]]);named(w+'_pressure_plate',1,[[p,p]]);named(w+'_fence_gate',1,[['stick',p,'stick'],['stick',p,'stick']]);named(w+'_sign',3,[[p,p,p],[p,p,p],[0,'stick',0]]);named(w+'_boat',1,[[p,0,p],[p,p,p]]);shapeless(w+'_chest_boat',1,w+'_boat','chest');named(w+'_hanging_sign',6,[['chain',0,'chain'],['stripped_'+l,'stripped_'+l,'stripped_'+l],['stripped_'+l,'stripped_'+l,'stripped_'+l]]);}
for(const [base,prefix] of [['stone','stone'],['smooth_stone','smooth_stone'],['cobblestone','cobblestone'],['mossy_cobblestone','mossy_cobblestone'],['stone_bricks','stone_brick'],['mossy_stone_bricks','mossy_stone_brick'],['granite','granite'],['diorite','diorite'],['andesite','andesite'],['polished_granite','polished_granite'],['polished_diorite','polished_diorite'],['polished_andesite','polished_andesite'],['sandstone','sandstone'],['red_sandstone','red_sandstone'],['smooth_sandstone','smooth_sandstone'],['smooth_red_sandstone','smooth_red_sandstone'],['cut_sandstone','cut_sandstone'],['cut_red_sandstone','cut_red_sandstone'],['bricks','brick'],['mud_bricks','mud_brick'],['nether_bricks','nether_brick'],['red_nether_bricks','red_nether_brick'],['blackstone','blackstone'],['polished_blackstone','polished_blackstone'],['polished_blackstone_bricks','polished_blackstone_brick'],['cobbled_deepslate','cobbled_deepslate'],['polished_deepslate','polished_deepslate'],['deepslate_bricks','deepslate_brick'],['deepslate_tiles','deepslate_tile'],['tuff','tuff'],['polished_tuff','polished_tuff'],['tuff_bricks','tuff_brick'],['prismarine','prismarine'],['prismarine_bricks','prismarine_brick'],['dark_prismarine','dark_prismarine'],['quartz_block','quartz'],['smooth_quartz','smooth_quartz'],['purpur_block','purpur'],['end_stone_bricks','end_stone_brick'],['resin_bricks','resin_brick'],['bamboo_mosaic','bamboo_mosaic'],['packed_ice_bricks','packed_ice_brick'],['snow_bricks','snow_brick'],['polished_calcite_bricks','polished_calcite_brick'],['polished_calcite','polished_calcite']]){named(prefix+'_slab',6,[[base,base,base]]);named(prefix+'_stairs',4,[[base,0,0],[base,base,0],[base,base,base]]);named(prefix+'_wall',6,[[base,base,base],[base,base,base]]);}
for(const [out,base,qty] of [['polished_granite','granite',4],['polished_diorite','diorite',4],['polished_andesite','andesite',4],['polished_tuff','tuff',4],['tuff_bricks','polished_tuff',4],['polished_blackstone','blackstone',4],['polished_blackstone_bricks','polished_blackstone',4],['polished_deepslate','cobbled_deepslate',4],['deepslate_bricks','polished_deepslate',4],['deepslate_tiles','deepslate_bricks',4],['bricks','brick',1],['nether_bricks','nether_brick',1],['mud_bricks','packed_mud',4],['quartz_block','quartz',1],['prismarine','prismarine_shard',1],['end_stone_bricks','end_stone',4],['clay','clay_ball',1],['snow_block','snowball',1],['glowstone','glowstone_dust',1],['red_sandstone','red_sand',1],['resin_bricks','resin_brick',1]])named(out,qty,sq(base));
for(const [out,base] of [['chiseled_stone_bricks','stone_brick_slab'],['chiseled_sandstone','sandstone_slab'],['chiseled_red_sandstone','red_sandstone_slab'],['chiseled_quartz_block','quartz_slab'],['chiseled_nether_bricks','nether_brick_slab'],['chiseled_polished_blackstone','polished_blackstone_slab'],['chiseled_deepslate','cobbled_deepslate_slab'],['chiseled_tuff','tuff_slab'],['chiseled_tuff_bricks','tuff_brick_slab'],['chiseled_resin_bricks','resin_brick_slab'],['bamboo_mosaic','bamboo_slab'],['purpur_pillar','purpur_slab']])named(out,1,[[base],[base]]);
for(const [item,block] of [['emerald','emerald_block'],['lapis_lazuli','lapis_block'],['redstone','redstone_block'],['copper_ingot','copper_block'],['netherite_ingot','netherite_block'],['raw_iron','raw_iron_block'],['raw_gold','raw_gold_block'],['raw_copper','raw_copper_block'],['wheat','hay_block'],['slime_ball','slime_block'],['dried_kelp','dried_kelp_block'],['bone_meal','bone_block']]){named(block,1,nine(item));named(item,9,[[block]]);}
for(const [n,i] of [['iron_nugget','iron_ingot'],['gold_nugget','gold_ingot'],['copper_nugget','copper_ingot']]){named(i,1,nine(n));named(n,9,[[i]]);}
for(const d of Object.keys(mcDyes)){let dye=d+'_dye',w=d+'_wool';named(d+'_carpet',3,[[w,w]]);for(const p of woods.map(w=>w+'_planks'))named(d+'_bed',1,[[w,w,w],[p,p,p]]);named(d+'_banner',1,[[w,w,w],[w,w,w],[0,'stick',0]]);named(d+'_stained_glass',8,[['glass','glass','glass'],['glass',dye,'glass'],['glass','glass','glass']]);named(d+'_stained_glass_pane',16,[[d+'_stained_glass',d+'_stained_glass',d+'_stained_glass'],[d+'_stained_glass',d+'_stained_glass',d+'_stained_glass']]);named(d+'_terracotta',8,[['terracotta','terracotta','terracotta'],['terracotta',dye,'terracotta'],['terracotta','terracotta','terracotta']]);shapeless(d+'_candle',1,'candle',dye);shapeless(d+'_bundle',1,'bundle',dye);shapeless(d+'_shulker_box',1,'shulker_box',dye);shapeless(d+'_concrete_powder',8,'sand','sand','sand','sand','gravel','gravel','gravel','gravel',dye);shapeless(w,1,'white_wool',dye);}
for(const [out,qty,inputs] of [['paper',3,['sugar_cane','sugar_cane','sugar_cane']],['sugar',1,['sugar_cane']],['book',1,['paper','paper','paper','leather']],['bone_meal',3,['bone']],['blaze_powder',2,['blaze_rod']],['magma_cream',1,['blaze_powder','slime_ball']],['ender_eye',1,['blaze_powder','ender_pearl']],['fire_charge',3,['blaze_powder','coal','gunpowder']],['pumpkin_pie',1,['pumpkin','egg','sugar']],['mushroom_stew',1,['red_mushroom','brown_mushroom','bowl']],['beetroot_soup',1,['beetroot','beetroot','beetroot','beetroot','beetroot','beetroot','bowl']],['netherite_ingot',1,['netherite_scrap','netherite_scrap','netherite_scrap','netherite_scrap','gold_ingot','gold_ingot','gold_ingot','gold_ingot']],['packed_mud',1,['mud','wheat']],['mossy_cobblestone',1,['cobblestone','vine']],['mossy_stone_bricks',1,['stone_bricks','vine']],['pink_dye',2,['red_dye','white_dye']],['orange_dye',2,['red_dye','yellow_dye']],['purple_dye',2,['red_dye','blue_dye']],['lime_dye',2,['green_dye','white_dye']],['cyan_dye',2,['green_dye','blue_dye']],['gray_dye',2,['black_dye','white_dye']],['light_blue_dye',2,['blue_dye','white_dye']],['light_gray_dye',2,['gray_dye','white_dye']]])shapeless(out,qty,...inputs);
for(const [o,q,p] of [['ladder',3,[['stick',0,'stick'],['stick','stick','stick'],['stick',0,'stick']]],['rail',16,[['iron_ingot',0,'iron_ingot'],['iron_ingot','stick','iron_ingot'],['iron_ingot',0,'iron_ingot']]],['powered_rail',6,[['gold_ingot',0,'gold_ingot'],['gold_ingot','stick','gold_ingot'],['gold_ingot','redstone','gold_ingot']]],['minecart',1,[['iron_ingot',0,'iron_ingot'],['iron_ingot','iron_ingot','iron_ingot']]],['hopper',1,[['iron_ingot',0,'iron_ingot'],['iron_ingot','chest','iron_ingot'],[0,'iron_ingot',0]]],['anvil',1,[['iron_block','iron_block','iron_block'],[0,'iron_ingot',0],['iron_ingot','iron_ingot','iron_ingot']]],['iron_bars',16,[['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','iron_ingot','iron_ingot']]],['iron_door',3,[['iron_ingot','iron_ingot'],['iron_ingot','iron_ingot'],['iron_ingot','iron_ingot']]],['iron_trapdoor',1,sq('iron_ingot')],['lantern',1,[['iron_nugget','iron_nugget','iron_nugget'],['iron_nugget','torch','iron_nugget'],['iron_nugget','iron_nugget','iron_nugget']]],['candle',1,[['string'],['honeycomb']]],['enchanting_table',1,[[0,'book',0],['diamond','obsidian','diamond'],['obsidian','obsidian','obsidian']]],['compass',1,[[0,'iron_ingot',0],['iron_ingot','redstone','iron_ingot'],[0,'iron_ingot',0]]],['clock',1,[[0,'gold_ingot',0],['gold_ingot','redstone','gold_ingot'],[0,'gold_ingot',0]]],['glass_bottle',3,[['glass',0,'glass'],[0,'glass',0]]],['flower_pot',1,[['brick',0,'brick'],[0,'brick',0]]],['bowl',4,[['oak_planks',0,'oak_planks'],[0,'oak_planks',0]]],['painting',1,[['stick','stick','stick'],['stick','white_wool','stick'],['stick','stick','stick']]],['item_frame',1,[['stick','stick','stick'],['stick','leather','stick'],['stick','stick','stick']]],['furnace',1,ring('blackstone')],['furnace',1,ring('cobbled_deepslate')],['blast_furnace',1,[['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','furnace','iron_ingot'],['smooth_stone','smooth_stone','smooth_stone']]],['smoker',1,[[0,'oak_log',0],['oak_log','furnace','oak_log'],[0,'oak_log',0]]],['bookshelf',1,[['oak_planks','oak_planks','oak_planks'],['book','book','book'],['oak_planks','oak_planks','oak_planks']]],['piston',1,[['oak_planks','oak_planks','oak_planks'],['cobblestone','iron_ingot','cobblestone'],['cobblestone','redstone','cobblestone']]],['mace',1,[['heavy_core'],['breeze_rod']]],['spyglass',1,[['amethyst_shard'],['copper_ingot'],['copper_ingot']]]])named(o,q,p);
// Legitimate wood tag alternatives (mixed species are permitted in generic plank recipes).
for(const a of woods)for(const b of woods){const x=a+'_planks',y=b+'_planks';named('stick',4,[[x],[y]]);named('crafting_table',1,[[x,y],[y,x]]);named('crafting_table',1,[[x,x],[y,y]]);named('chest',1,[[x,y,x],[y,0,y],[x,y,x]]);named('bowl',4,[[x,0,y],[0,x,0]]);named('bookshelf',1,[[x,x,x],['book','book','book'],[y,y,y]]);}
for(const a of woods)for(const b of woods)for(const c of woods){const x=a+'_planks',y=b+'_planks',z=c+'_planks';named('crafting_table',1,[[x,y],[z,x]]);named('chest',1,[[x,y,z],[x,0,z],[x,y,z]]);}
const BUILTIN_RECIPE_COUNT=GRID_RECIPES.length;

function matchGrid(cells,size){let xs=[],ys=[];for(let i=0;i<cells.length;i++)if(cells[i]){xs.push(i%size);ys.push(Math.floor(i/size));}if(!xs.length)return null;const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys),w=r-l+1,h=b-t+1;const matrix=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>cells[(t+y)*size+l+x]));const shaped=recipeKey(matrix),loose=recipeKey(matrix,true);return recipeMap.get(shaped)||recipeMap.get(loose)||null;}
function gridIngredients(cells){const count=new Map();for(const id of cells)if(id)count.set(id,(count.get(id)||0)+1);return [...count];}
const QUESTS=[{k:'hunters',icon:112,t:'NIGHT WATCH',d:'Defeat 5 night stalkers',n:5,rew:[[113,8]],xp:90},{k:'walked',icon:27,t:'EXPLORER',d:'Travel 1000 blocks',n:1000,rew:[[22,20]],xp:100},
 {k:'log',icon:7,t:'TIMBER!',d:'Chop 5 oak logs',n:5,rew:[[9,16]],xp:30},
 {k:'crafts',icon:9,t:'CRAFTY',d:'Craft items 3 times',n:3,rew:[[100,8]],xp:25},
 {k:'torchPlaced',icon:22,t:'LET THERE BE LIGHT',d:'Place 4 torches',n:4,rew:[[13,2]],xp:40},
 {k:'stone',icon:4,t:'STONE AGE',d:'Mine 12 stone',n:12,rew:[[12,16]],xp:30},
 {k:'deep',icon:102,t:'INTO THE DEEP',d:'Descend below Y=10',n:1,rew:[[22,12]],xp:40},
 {k:'diamond',icon:102,t:'DIAMONDS!',d:'Mine a diamond ore',n:1,rew:[[13,6]],xp:100},
 {k:'placed',icon:11,t:'ARCHITECT',d:'Place 40 blocks',n:40,rew:[[10,24]],xp:50},
 {k:'sky',icon:26,t:'TOUCH THE SKY',d:'Reach Y=48',n:1,rew:[[6,16]],xp:60},
 {k:'nights',icon:13,t:'NIGHT OWL',d:'Survive a full night',n:1,rew:[[100,12]],xp:50},
 {k:'placed2',icon:9,t:'HOME SWEET HOME',d:'Place 150 blocks total',n:150,rew:[[13,12]],xp:150},
 {k:'bonks',icon:24,t:'CRITTER BONKER',d:'Bonk 3 wandering critters',n:3,rew:[[9,12]],xp:35}
];
for(const depth of [10,20,30,40,50,60,63])QUESTS.push({k:"depth_"+depth,src:"depthReached",icon:27,t:"DEEP DESCENT "+depth,d:"Reach Y=-"+depth+" in survival",n:depth,rew:[],xp:80});
for(const n of [80,120,160,200,240,280,319])QUESTS.push({k:'altitude_'+n,src:'altitude',icon:26,t:'SKYBOUND '+n,d:'Reach Y='+n+' in survival',n,rew:[],xp:60});
const qCounter=(q,cnt)=>cnt[q.src|| (q.k==='placed2'?'placed':q.k)]||0;
for(const [src,icon,verb,steps] of [['mined',4,'Mine',[50,250,1000,5000]],['walked',27,'Travel',[2500,5000,10000,50000]],['placed',9,'Build',[250,500,1000,2500]],['crafts',103,'Craft',[10,25,100]],['hunters',112,'Defeat',[10,25,50]],['log',7,'Gather logs',[25,100,500]],['nights',13,'Survive nights',[3,10,25]],['diamond',102,'Find diamonds',[5,20,50]]]) for(const n of steps)QUESTS.push({k:src+'_'+n,src,icon,t:verb.toUpperCase()+' '+n,d:verb+' '+n+(src==='walked'?' blocks':''),n,rew:[],xp:Math.min(250,25+Math.floor(n/10))});
RECIPES.push({out:[4,4],ins:[[27,4]],name:'Break slate into cobblestone'},{out:[9,2],ins:[[103,4]],name:'Reclaimed boards'},{out:[28,4],ins:[[12,4],[8,1]],name:'Moss-covered bricks'},{out:[29,8],ins:[[2,6],[5,2]],name:'Adobe blocks'},{out:[11,8],ins:[[29,8],[100,1]],name:'Kiln-fired bricks'},{out:[13,2],ins:[[101,2],[22,4]],name:'Lantern bundle'},{out:[30,2],ins:[[100,18]],name:'Fuel storage'},{out:[27,8],ins:[[4,8]],name:'Slate masonry'});

/* face table: d=normal, c=4 corners CCW, s=shade, a1/a2 tangent axes */
const FACES=[
 {d:[1,0,0], c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]], s:.62,a1:1,a2:2},
 {d:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]], s:.62,a1:1,a2:2},
 {d:[0,1,0], c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]], s:1.0,a1:0,a2:2},
 {d:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]], s:.52,a1:0,a2:2},
 {d:[0,0,1], c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]], s:.8,a1:0,a2:1},
 {d:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]], s:.8,a1:0,a2:1}
];
const AO_L=[1,.84,.7,.56];

/* ============================== NOISE ============================== */
const SEED_MASK=(1n<<64n)-1n, SEED_MIN_SIGNED=-(1n<<63n);
function randomSeed64(){const a=new Uint32Array(2);crypto.getRandomValues(a);return ((BigInt(a[0])<<32n)|BigInt(a[1])).toString();}
function normalizeSeed64(value){const s=String(value);if(s.length===0)return randomSeed64();
 if(/^[+-]?\d+$/.test(s)&&s.replace(/^[+-]?0*/,'').length<=20){const n=BigInt(s);if(n>=SEED_MIN_SIGNED&&n<=SEED_MASK)return BigInt.asUintN(64,n).toString();}
 // Text aliases are hashed to a 64-bit integer, then displayed as the canonical decimal seed.
 let n=14695981039346656037n;for(const b of new TextEncoder().encode(s)){n=((n^BigInt(b))*1099511628211n)&SEED_MASK;}return n.toString();}
let jpTerrain=false;
let hardcore=false,hardcoreDead=false,seedLabel='',worldName='My World',saturation=25,exhaustion=0;
function exhaust(n){if(CFG.difficulty==='peaceful')return;if(CFG.classicSurvival===false||invulnerable()||!CFG.needs)return;exhaustion+=n;while(exhaustion>=4){exhaustion-=4;if(saturation>0)saturation=Math.max(0,saturation-5);else terra.food=Math.max(0,terra.food-5);}}
function enforceHardcore(){if(!hardcore)return;Object.assign(CFG,{mode:hardcoreDead?'spectator':'survival',difficulty:'hard',keepItems:false,strictTools:true,needs:true,classicSurvival:true,allowCheats:false,spawnMobs:true});}
function syncHardcore(){enforceHardcore();for(const id of ['sMode','quickMode','horizonDifficulty','keepItems','strictTools','terraNeeds','allowCheats','mc_spawnMobs','classicSurvival']){const el=$(id);if(el)el.disabled=hardcore;}document.body.classList.toggle("hardcore-world",hardcore);const el=$('hardcoreStatus');if(el)el.textContent=hardcore?(hardcoreDead?'Hardcore · world completed · spectator only':'Hardcore · one life · hard difficulty'):'Current world · '+CFG.mode;}

let SEEDF=13.7,legacyTerrain=false,terrainProfile=7,seedEngine=64,seedLo=0,seedHi=0;
function initNoise(seed,engine=64){seedEngine=engine;if(engine!==64){SEEDF=(seedHash(String(seed))%100000)*0.6180339887+13.7;return;}
 // SplitMix64 is bijective over 64 bits. Keep both 32-bit halves for hot noise loops.
 let n=(BigInt(seed)+0x9e3779b97f4a7c15n)&SEED_MASK;n=((n^(n>>30n))*0xbf58476d1ce4e5b9n)&SEED_MASK;n=((n^(n>>27n))*0x94d049bb133111ebn)&SEED_MASK;n^=n>>31n;seedLo=Number(n&0xffffffffn)|0;seedHi=Number(n>>32n)|0;}
function avalanche32(v){v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return (v^(v>>>16))>>>0;}
function lattice64(x,y,z,salt){const a=avalanche32(seedLo^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(z,0xc2b2ae3d)^salt);
 const b=avalanche32(seedHi^Math.imul(x,0x27d4eb2f)^Math.imul(y,0x165667b1)^Math.imul(z,0xd3a2646c)^Math.imul(salt,0x85ebca6b)^a);
 return (a*2097152+(b>>>11))/9007199254740992;}
function h2(x,y){if(seedEngine===64)return lattice64(x,y,0,0x51ed270b);const n=Math.sin(x*128.4+y*311.7+SEEDF)*43758.5453123;return n-Math.floor(n);}
function h3(x,y,z){if(seedEngine===64)return lattice64(x,y,z,0x68bc21eb);const n=Math.sin(x*128.4+y*311.7+z*74.7+SEEDF)*43758.5453123;return n-Math.floor(n);}
function n2(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 return lerp(lerp(h2(xi,yi),h2(xi+1,yi),u),lerp(h2(xi,yi+1),h2(xi+1,yi+1),u),v);}
function n3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,
 u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
 const a=lerp(lerp(h3(xi,yi,zi),h3(xi+1,yi,zi),u),lerp((legacyTerrain?h2(xi,yi+1):h3(xi,yi+1,zi)),h3(xi+1,yi+1,zi),u),v);
 const b=lerp(lerp(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),lerp(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v);
 return lerp(a,b,w);}
function fbm2(x,y,o){let a=0,amp=.5,f=1,tot=0;for(let i=0;i<o;i++){a+=n2(x*f,y*f)*amp;tot+=amp;amp*=.5;f*=2;}return a/tot;}
function columnInfo(x,z){
 const c=fbm2(x*.0045,z*.0045,4), mt=fbm2(x*.012+500,z*.012+500,4),
 temp=fbm2(x*.0025+900,z*.0025+900,3), moist=fbm2(x*.003+1700,z*.003+1700,3);
 if(terrainProfile>=3){
  const land=fbm2(x*.0028+310,z*.0028-140,4),ridge=1-Math.abs(fbm2(x*.009+220,z*.009-380,4)*2-1),river=Math.abs(fbm2(x*.008+1500,z*.008-1200,3)-.5);
  let height=9+(land-.43)*75+Math.pow(smoothstep(.53,.82,mt),1.25)*(50+ridge*105)+(n2(x*.055,z*.055)-.5)*5;
  if(land<.43)height=lerp(-18,10,smoothstep(.25,.43,land));else height=lerp(height,11.5,1-smoothstep(.009,.040,river));
  if(terrainProfile===8){
   const d=Math.max(Math.abs(x-7),Math.abs(z-5));
   if(d<=23)return {h:65,b:0};
   height=lerp(16,Math.min(height,22+(d-23)*.7),smoothstep(23,50,d));
  }
  const h=clamp(Math.floor(height),-25,188),b=h>=57?4:temp>.60&&moist<.48?2:temp<.34?3:moist>.52?1:0;return {h:h+(terrainProfile>=7?49:0),b};
 }
 if(!legacyTerrain){
  const ridge=1-Math.abs(fbm2(x*.010+220,z*.010-380,4)*2-1);
  const river=Math.abs(fbm2(x*.008+1500,z*.008-1200,3)-.50);
  let height=9+c*24+Math.pow(smoothstep(.52,.78,mt),1.3)*(18+ridge*18)+(n2(x*.07,z*.07)-.5)*3;
  height=lerp(height,11.5,1-smoothstep(.014,.065,river));
  const h=clamp(Math.floor(height),3,54);const b=h>=33?4:temp>.60&&moist<.48?2:temp<.34?3:moist>.52?1:0;return {h,b};
 }
 let h=4+c*30;
 h+=smoothstep(.58,.78,mt)*(14+mt*24);
 h+=(n2(x*.05,z*.05)-.5)*4;
 h=Math.max(2,Math.min(54,Math.floor(h)));
 let b;
 if(h>=29)b=4; else if(temp>.62&&moist<.5)b=2; else if(temp<.33)b=3; else if(moist>.55)b=1; else b=0;
 return {h,b};
}

/* ============================== TEXTURES ============================== */
let atlasCanvas,atlasTex,waterTex,crackTexs=[],sunTex,moonTex,glowTex,UVT=[],tileAvg=[];
const iconCache={},itemTexCache={};
let heartImg={},bubbleImg={},hungerImg={};
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function px(ctx,x,y,r,g,b,a){ctx.fillStyle='rgba('+r+','+g+','+b+','+(a===undefined?1:a)+')';ctx.fillRect(x,y,1,1);}
function noiseFill(ctx,base,v,rg,alpha){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=(rg()-.5)*2*v;
 px(ctx,x,y,clamp(base[0]+d,0,255)|0,clamp(base[1]+d,0,255)|0,clamp(base[2]+d,0,255)|0,alpha===undefined?1:alpha);}}
function makeTextures(){
 atlasCanvas=cnv(1024,1024);const A=atlasCanvas.getContext('2d',{willReadFrequently:true});
 function mottled(ctx,base,variance,rg,alpha){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const bias=((x+y)&1)?-3:3;const d=((rg()-.5)*2*variance+bias)|0;px(ctx,x,y,clamp(base[0]+d,0,255)|0,clamp(base[1]+d,0,255)|0,clamp(base[2]+d,0,255)|0,alpha===undefined?1:alpha);}}
 function dot(ctx,x,y,col,a){px(ctx,x,y,col[0],col[1],col[2],a===undefined?1:a);}
 function sprinkle(ctx,colors,count,rg){for(let i=0;i<count;i++){const c=colors[Math.floor(rg()*colors.length)],x=Math.floor(rg()*16),y=Math.floor(rg()*16);dot(ctx,x,y,c);if(rg()<.18&&x<15)dot(ctx,x+1,y,c);if(rg()<.12&&y<15)dot(ctx,x,y+1,c);}}
 function drawOre(ctx,baseCols,rg=mulberry(911+baseCols[0][0])){painters[3](ctx,mulberry(733));for(let i=0;i<8;i++){const x=1+Math.floor(rg()*13),y=1+Math.floor(rg()*13),c=baseCols[Math.floor(rg()*baseCols.length)];dot(ctx,x,y,c);if(x<15)dot(ctx,x+1,y,baseCols[Math.min(baseCols.length-1,1)]||c);if(y<15)dot(ctx,x,y+1,baseCols[Math.min(baseCols.length-1,2)]||c);if(x<15&&y<15&&rg()<.7)dot(ctx,x+1,y+1,baseCols[Math.min(baseCols.length-1,3)]||c);}}
 const painters=[
  /*0 grass top*/(c,r)=>{mottled(c,[123,192,66],16,r);sprinkle(c,[[85,137,49],[92,148,52],[126,188,74],[144,198,82]],38,r);for(let i=0;i<6;i++){const x=rndi(15),y=rndi(15);dot(c,x,y,[171,201,96]);dot(c,x+1,y,[107,163,58]);}},
  /*1 grass side*/(c,r)=>{painters[2](c,r);for(let x=0;x<16;x++){dot(c,x,0,[108,171,64]);dot(c,x,1,[100,160,59]);if(r()<.75)dot(c,x,2,[92,149,54]);}for(let x=0;x<16;x++)if(r()<.55){const y=2+rndi(2);dot(c,x,y,[84,138,48]);if(x>0&&r()<.3)dot(c,x-1,y,[84,138,48]);}},
  /*2 dirt*/(c,r)=>{mottled(c,[134,96,67],14,r);sprinkle(c,[[117,80,57],[150,109,77],[161,122,88],[98,69,47]],28,r);},
  /*3 stone*/(c,r)=>{mottled(c,[125,125,125],10,r);sprinkle(c,[[100,100,100],[141,141,141],[149,149,149],[87,87,87]],24,r);for(let i=0;i<6;i++){const x=rndi(15),y=rndi(15);dot(c,x,y,[150,150,150]);if(x<15&&y<15)dot(c,x+1,y+1,[93,93,93]);}},
  /*4 cobble*/(c,r)=>{mottled(c,[115,115,115],8,r);c.fillStyle='rgba(76,76,76,1)';c.fillRect(0,4,16,1);c.fillRect(0,8,16,1);c.fillRect(0,12,16,1);[0,5,10,14].forEach(x=>c.fillRect(x,0,1,16));c.fillStyle='rgba(142,142,142,1)';c.fillRect(1,1,3,2);c.fillRect(6,1,3,2);c.fillRect(11,1,2,2);c.fillRect(1,5,2,2);c.fillRect(4,5,4,2);c.fillRect(10,5,3,2);c.fillRect(1,9,3,2);c.fillRect(5,9,3,2);c.fillRect(9,9,4,2);c.fillRect(2,13,4,2);c.fillRect(7,13,3,2);c.fillRect(11,13,2,2);},
  /*5 sand*/(c,r)=>{mottled(c,[218,208,160],9,r);sprinkle(c,[[194,183,136],[233,223,173],[206,193,146]],20,r);},
  /*6 sandstone side*/(c,r)=>{mottled(c,[217,205,156],6,r);c.fillStyle='rgba(188,174,126,1)';[4,9,13].forEach(y=>c.fillRect(0,y,16,1));c.fillStyle='rgba(235,225,182,1)';c.fillRect(0,0,16,1);c.fillRect(0,1,16,1);},
  /*7 sandstone top*/(c,r)=>{mottled(c,[223,212,167],5,r);sprinkle(c,[[205,193,145],[235,224,178]],12,r);},
  /*8 log side*/(c,r)=>{for(let x=0;x<16;x++){const b=(x%4===0||x%4===3)?[84,64,39]:[109,82,52];for(let y=0;y<16;y++){const d=((r()-.5)*12)|0;dot(c,x,y,[clamp(b[0]+d,0,255),clamp(b[1]+d,0,255),clamp(b[2]+d,0,255)]);}}c.fillStyle='rgba(63,48,30,1)';[0,4,8,12,15].forEach(x=>c.fillRect(x,0,1,16));},
  /*9 log top*/(c,r)=>{mottled(c,[146,109,72],6,r);c.fillStyle='rgba(101,73,46,1)';c.fillRect(1,1,14,14);c.fillStyle='rgba(174,131,86,1)';c.fillRect(2,2,12,12);c.fillStyle='rgba(137,101,66,1)';c.fillRect(4,4,8,8);c.fillStyle='rgba(115,84,54,1)';c.fillRect(6,6,4,4);c.fillStyle='rgba(84,62,38,1)';c.fillRect(7,7,2,2);},
  /*10 leaves*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(r()<.16){px(c,x,y,0,0,0,0);continue;}const cols=[[76,144,41],[55,116,38],[64,136,52],[98,162,64]];const cc=cols[Math.floor(r()*cols.length)];dot(c,x,y,cc,1);}for(let i=0;i<20;i++){const x=Math.floor(r()*15),y=Math.floor(r()*16);dot(c,x,y,[40,82,28],1);}},
  /*11 planks*/(c,r)=>{mottled(c,[157,118,77],7,r);c.fillStyle='rgba(111,82,49,1)';[3,7,11,15].forEach(y=>c.fillRect(0,y,16,1));c.fillStyle='rgba(182,140,91,1)';c.fillRect(0,0,16,1);c.fillRect(0,4,16,1);c.fillRect(0,8,16,1);c.fillRect(0,12,16,1);[[4,1],[11,5],[6,9],[13,13]].forEach(([x,y])=>{dot(c,x,y,[123,87,53]);dot(c,x+1,y,[100,69,40]);});},
  /*12 glass*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(c,x,y,0,0,0,0);c.fillStyle='rgba(218,235,244,0.95)';c.fillRect(0,0,16,1);c.fillRect(0,15,16,1);c.fillRect(0,0,1,16);c.fillRect(15,0,1,16);c.fillStyle='rgba(235,246,252,0.72)';[[3,3],[4,4],[10,4],[11,5],[5,10],[6,11]].forEach(([x,y])=>dot(c,x,y,[235,246,252],0.85));},
  /*13 brick*/(c,r)=>{mottled(c,[151,74,61],8,r);c.fillStyle='rgba(194,186,180,1)';for(let row=0;row<4;row++){c.fillRect(0,row*4+3,16,1);const ox=(row%2)*4;for(let x=ox;x<16;x+=8)c.fillRect(x,row*4,1,3);}},
  /*14 stonebrick*/(c,r)=>{mottled(c,[123,127,122],7,r);c.fillStyle='rgba(86,90,86,1)';[3,7,11,15].forEach(y=>c.fillRect(0,y,16,1));[7,3,11,7,3,11].forEach((x,i)=>c.fillRect(x,(i*4)%16,1,3));},
  /*15 glowstone*/(c,r)=>{mottled(c,[170,127,62],18,r);sprinkle(c,[[255,236,168],[246,207,110],[235,176,77],[186,134,64]],42,r);for(let i=0;i<5;i++){const x=2+rndi(11),y=2+rndi(11);dot(c,x,y,[255,244,190]);}},
  /*16 coal ore*/(c,r)=>{drawOre(c,[[31,31,34],[49,49,55],[74,74,80],[97,97,103]]);},
  /*17 iron ore*/(c,r)=>{drawOre(c,[[217,173,134],[199,155,118],[234,191,154],[174,132,98]]);},
  /*18 gold ore*/(c,r)=>{drawOre(c,[[245,206,63],[228,184,49],[255,230,120],[201,158,38]]);},
  /*19 diamond ore*/(c,r)=>{drawOre(c,[[90,223,217],[68,199,193],[173,255,247],[43,167,164]]);},
  /*20 bedrock*/(c,r)=>{mottled(c,[78,78,78],26,r);sprinkle(c,[[47,47,47],[109,109,109],[63,63,63]],44,r);},
  /*21 snow top*/(c,r)=>{mottled(c,[241,247,251],4,r);sprinkle(c,[[228,235,245],[250,252,255]],10,r);},
  /*22 snow side*/(c,r)=>{painters[2](c,r);for(let x=0;x<16;x++){dot(c,x,0,[242,247,252]);dot(c,x,1,[236,242,248]);if(r()<.65)dot(c,x,2,[229,237,244]);}},
  /*23 cactus side*/(c,r)=>{mottled(c,[88,135,56],10,r);c.fillStyle='rgba(55,95,38,1)';[1,5,10,14].forEach(x=>c.fillRect(x,0,1,16));sprinkle(c,[[132,185,95],[151,203,116]],16,r);},
  /*24 cactus top*/(c,r)=>{mottled(c,[89,138,61],7,r);c.fillStyle='rgba(58,95,38,1)';c.fillRect(4,4,8,8);c.fillStyle='rgba(120,178,90,1)';c.fillRect(5,5,6,6);c.fillStyle='rgba(42,74,28,1)';c.fillRect(7,7,2,2);},
  /*25 torch*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(c,x,y,0,0,0,0);for(let y=6;y<16;y++){dot(c,7,y,[122,90,49]);dot(c,8,y,[98,71,38]);}dot(c,7,5,[255,218,90]);dot(c,8,5,[255,178,55]);dot(c,7,4,[255,247,173]);dot(c,8,4,[255,208,92]);dot(c,6,5,[255,150,46],.65);dot(c,9,5,[255,150,46],.65);},
  /*26 poppy*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(c,x,y,0,0,0,0);for(let y=8;y<16;y++)dot(c,7,y,[58,118,48]);[[6,4],[7,3],[8,4],[6,5],[8,5],[7,5],[7,4],[5,4],[9,4]].forEach(p=>dot(c,p[0],p[1],[210,52,48]));dot(c,7,4,[44,32,28]);},
  /*27 dandelion*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(c,x,y,0,0,0,0);for(let y=8;y<16;y++)dot(c,7,y,[62,122,50]);[[6,4],[7,3],[8,4],[6,5],[8,5],[7,5],[7,4],[5,4],[9,4]].forEach(p=>dot(c,p[0],p[1],[245,212,66]));dot(c,7,4,[255,244,170]);},
  /*28 tallgrass*/(c,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(c,x,y,0,0,0,0);for(let i=0;i<9;i++){const x=1+rndi(14),h=6+rndi(8);for(let y=0;y<h;y++)dot(c,x,15-y,[(y&1)?87:67,((y&1)?142:118),49]);if(r()<.4&&x<15)dot(c,x+1,15-h+1,[108,160,63],0.92);}},
  /*29 water*/(c,r)=>{mottled(c,[33,135,203],10,r,.96);for(let y=2;y<16;y+=4){for(let x=0;x<16;x++)if((x+y)%3!==0)dot(c,x,y,[77,139,219],0.72);}for(let x=1;x<16;x+=5){dot(c,x,3,[189,224,255],0.6);dot(c,x+1<16?x+1:x,3,[139,195,248],0.45);}}
 ];
 for(let t=0;t<30;t++){const tc=cnv(16,16),ctx=tc.getContext('2d');painters[t](ctx,mulberry(t*991+7));
  const r=mulberry(781+t*371),rect=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  if(t===0){for(let k=0;k<27;k++){const x=Math.floor(r()*15),y=Math.floor(r()*15);rect(k%2?'#5f9638':'#a3c65f',x,y,1+(r()<.4),1);}}
  if(t===1){for(let x=0;x<16;x++){const h=2+Math.floor(r()*3);rect('#699a3f',x,0,1,h);rect('#4b7433',x,h,1,1);if(x%3===0)rect('#9db959',x,0,1,1);}}
  if(t===2||t===3||t===5){const cs=t===2?['#a27a53','#68482f']:t===3?['#9a9a95','#666866']:['#e9dcb1','#c7b98a'];for(let k=0;k<20;k++)rect(cs[k%2],Math.floor(r()*15),Math.floor(r()*16),1+(r()<.35),1);}
  if(t===4){for(let y=0;y<16;y+=4){rect('#555652',0,y+3,16,1);for(let x=(y%8?2:5);x<16;x+=6){rect('#636560',x,y,1,3);rect('#a4a6a0',x+1,y,3,1);}}}
  if(t===8){for(let k=0;k<15;k++)rect(k%2?'#6a4b30':'#977247',Math.floor(r()*16),Math.floor(r()*12),1,3);}
  if(t===11){for(let y=0;y<16;y+=4){rect('#cba26d',0,y,16,1);rect('#735333',y%8?4:11,y+1,1,2);}}
  if(t===29){for(let y=1;y<16;y+=4)for(let x=0;x<16;x+=4)rect('rgba(126,207,236,.7)',(x+y)%16,y,2,1);}

  const col=t%64,row=(t/64)|0;A.drawImage(tc,col*16,row*16);
  const d=ctx.getImageData(0,0,16,16).data;let rr=0,gg=0,bb=0,n=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]>40){rr+=d[i];gg+=d[i+1];bb+=d[i+2];n++;}}
  n=n||1;tileAvg[t]=[rr/n/255,gg/n/255,bb/n/255];
 }
 atlasTex=mcAtlas(atlasCanvas);
 const wc=cnv(16,16);wc.getContext('2d').drawImage(atlasCanvas,29*16,0,16,16,0,0,16,16);
 waterTex=new THREE.CanvasTexture(wc);waterTex.magFilter=THREE.NearestFilter;waterTex.minFilter=THREE.NearestMipmapLinearFilter;waterTex.generateMipmaps=true;
 waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;
 for(let s=0;s<10;s++){const cc=cnv(16,16),ctx=cc.getContext('2d'),rg=mulberry(313+s*97);
  const branches=3+Math.floor(s*1.3),reach=2+Math.floor(s*1.35);
  for(let b=0;b<branches;b++){
   let x=7+(b%2),y=7+((b>>1)%2),ang=(b/branches)*Math.PI*2+(rg()-.5)*.45;
   for(let i=0;i<reach;i++){
    const ix=clamp(Math.round(x),0,15),iy=clamp(Math.round(y),0,15);
    ctx.fillStyle='rgba(12,12,12,'+(0.55+s*0.04)+')';ctx.fillRect(ix,iy,1,1);
    if(s>=5&&ix<15&&rg()<.35){ctx.fillStyle='rgba(255,255,255,0.14)';ctx.fillRect(ix+1,iy,1,1);}
    ang+=(rg()-.5)*.7;x+=Math.cos(ang)*.9;y+=Math.sin(ang)*.9;
   }
  }
  const tx=new THREE.CanvasTexture(cc);tx.magFilter=THREE.NearestFilter;tx.minFilter=THREE.NearestFilter;tx.generateMipmaps=false;crackTexs.push(tx);}
 const sc=cnv(16,16),sx=sc.getContext('2d');sx.fillStyle='rgba(255,232,140,0.45)';sx.fillRect(1,1,14,14);sx.fillStyle='#ffe996';sx.fillRect(2,2,12,12);sx.fillStyle='#fff8dc';sx.fillRect(4,4,8,8);
 if(CFG.jpClassic===false){sx.clearRect(0,0,16,16);sx.fillStyle='#fff6dc';sx.beginPath();sx.arc(8,8,6.5,0,Math.PI*2);sx.fill();}sunTex=new THREE.CanvasTexture(sc);sunTex.magFilter=THREE.NearestFilter;sunTex.minFilter=THREE.NearestFilter;sunTex.generateMipmaps=false;
 const mc=cnv(16,16),mx=mc.getContext('2d');mx.fillStyle='#dfe4f2';mx.fillRect(2,2,12,12);mx.fillStyle='#b2b8cb';mx.fillRect(4,4,3,3);mx.fillRect(9,7,3,2);mx.fillRect(5,9,2,3);mx.fillStyle='#969db3';mx.fillRect(5,5,1,1);mx.fillRect(10,8,1,1);
 if(CFG.jpClassic===false){mx.clearRect(0,0,16,16);mx.fillStyle='#d8dce8';mx.beginPath();mx.arc(8,8,6.5,0,Math.PI*2);mx.fill();}moonTex=new THREE.CanvasTexture(mc);moonTex.magFilter=THREE.NearestFilter;moonTex.minFilter=THREE.NearestFilter;moonTex.generateMipmaps=false;
 const gc=cnv(64,64),gx=gc.getContext('2d');const grad=gx.createRadialGradient(32,32,4,32,32,32);
 grad.addColorStop(0,'rgba(255,240,200,0.9)');grad.addColorStop(.4,'rgba(255,210,130,0.35)');grad.addColorStop(1,'rgba(255,190,100,0)');
 gx.fillStyle=grad;gx.fillRect(0,0,64,64);glowTex=new THREE.CanvasTexture(gc);
 const HROWS=['01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000'];
 function drawHeart(mode){const c=cnv(9,9),x=c.getContext('2d');
  for(let y=0;y<8;y++)for(let i=0;i<8;i++){if(HROWS[y][i]!=='1')continue;
   let col=mode==='empty'?[62,58,58]:(mode==='half'&&i>3?[62,58,58]:[224,44,44]);
   x.fillStyle='rgb('+col.join(',')+')';x.fillRect(i,y,1,1);}
  if(mode!=='empty'){x.fillStyle='#ff9a9a';x.fillRect(1,1,1,1);}return c.toDataURL();}
 heartImg={full:drawHeart('full'),half:drawHeart('half'),empty:drawHeart('empty')};
 function drawBub(full){const c=cnv(9,9),x=c.getContext('2d');x.fillStyle=full?'#5a9cf0':'#3a4048';
  x.fillRect(2,1,5,7);x.fillRect(1,2,7,5);if(full){x.fillStyle='#d8ecff';x.fillRect(2,2,2,2);}return c.toDataURL();}
 bubbleImg={full:drawBub(true),empty:drawBub(false)};
 // Original pixel-art drumsticks; two food points per icon.
 function drawFood(mode){const c=cnv(11,11),ctx=c.getContext('2d');const rows=['.....####..','....######.','...########','...########','..########.','..#######..','...#####...','.###.##....','#####......','#####......','.###.......'];
 for(let y=0;y<11;y++)for(let x=0;x<11;x++){if(rows[y][x]!=='#')continue;const bone=y>=7&&x<=4;const edge=!(rows[y-1]?.[x]==='#'&&rows[y+1]?.[x]==='#'&&rows[y][x-1]==='#'&&rows[y][x+1]==='#');const filled=mode==='full'||mode==='half'&&x>=5;ctx.fillStyle=edge?'#291b16':!filled?'#51413b':bone?'#eee1bb':y<4?'#bd7041':'#90502d';ctx.fillRect(x,y,1,1);}
 if(mode!=='empty'){ctx.fillStyle='#e6a16a';ctx.fillRect(6,2,2,1);if(mode==='full')ctx.fillRect(5,3,1,1);}return c.toDataURL();}
 hungerImg={full:drawFood('full'),half:drawFood('half'),empty:drawFood('empty')};
 const gr=cnv(64,64),gx2=gr.getContext('2d');const id=gx2.createImageData(64,64);
 for(let i=0;i<id.data.length;i+=4){const v=rndi(255);id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=10;}
 gx2.putImageData(id,0,0);$('grain').style.backgroundImage='url('+gr.toDataURL()+')';
 const dc=cnv(16,16);painters[2](dc.getContext('2d'),mulberry(2));
 document.documentElement.style.setProperty('--dirtimg','url('+dc.toDataURL()+')');
 const fav=document.createElement('link');fav.rel='icon';fav.href=iconURL(1);document.head.appendChild(fav);
}

let horizonBump=null;
function makeTerraAtlas(src){

 const N=128,c=cnv(N*8,N*8),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;
 const palettes={0:[73,108,43],1:[104,77,50],2:[113,83,55],3:[116,119,115],4:[105,108,105],5:[192,175,131],6:[181,156,109],7:[195,175,130],8:[99,74,46],9:[153,116,71],10:[53,91,41],11:[155,115,70],13:[145,75,51],14:[116,120,115],20:[57,59,59],21:[220,232,235],22:[111,92,71],23:[54,100,53],24:[70,113,57]};
 for(let t=0;t<30;t++){const tx=(t%8)*N,ty=(t>>3)*N;ctx.drawImage(src,(t%8)*16,(t>>3)*16,16,16,tx,ty,N,N);const d=ctx.getImageData(tx,ty,N,N),p=d.data,rg=mulberry(t*949+2026),base=palettes[t];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;if(p[i+3]<25)continue;const f=n2(x*.055+t*9,y*.055),f2=n2(x*.23+t*13,y*.23),grain=(rg()-.5)*21;let detail=(f-.5)*36+(f2-.5)*24+grain;
   if(t===0||t===10){detail+=Math.sin(x*2.1+y*.6+f*9)*8;if(rg()<.06)detail+=24;}
   if(t===8||t===11){detail+=Math.sin(x*(t===8?.36:.05)+f*8+y*.035)*14;}
   if(t===9){detail+=Math.sin(Math.hypot(x-64,y-64)*.52+f*3)*15;}
   if(t===3||t===4||t===14){detail+=Math.abs(f-.5)<.025?-22:0;}
   for(let k=0;k<3;k++){const orig=p[i+k];p[i+k]=clamp((base?orig*.64+base[k]*.36:orig)+detail,0,255);}
  }ctx.putImageData(d,tx,ty);
 }
 for(let t=30;t<32;t++){tileAvg[t]=tileAvg[t===30?3:10];ctx.drawImage(c,(t===30?3:2)*N,(t===30?0:1)*N,N,N,(t%8)*N,(t>>3)*N,N,N);src.getContext("2d").drawImage(c,(t%8)*N,(t>>3)*N,N,N,(t%8)*16,(t>>3)*16,16,16);}for(let t=0;t<32;t++){const x=t%8*N,y=(t>>3)*N;UVT[t]=[(x+1)/(N*8),1-(y+N-1)/(N*8),(x+N-1)/(N*8),1-(y+1)/(N*8)];}const bc=cnv(c.width,c.height),bx=bc.getContext('2d'),bd=ctx.getImageData(0,0,c.width,c.height);for(let i=0;i<bd.data.length;i+=4){const a=bd.data[i]*.3+bd.data[i+1]*.59+bd.data[i+2]*.11;bd.data[i]=bd.data[i+1]=bd.data[i+2]=a;bd.data[i+3]=255;}bx.putImageData(bd,0,0);horizonBump=new THREE.CanvasTexture(bc);horizonBump.anisotropy=4;const texture=new THREE.CanvasTexture(c);texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.anisotropy=8;return texture;
}
function iconURL(id){
 if(iconCache[id])return iconCache[id];
 const c=cnv(48,48),x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const R=REG[id];
 function tileCanvas(t){const tc=cnv(16,16);tc.getContext('2d').drawImage(atlasCanvas,(t%64)*16,((t/64)|0)*16,16,16,0,0,16,16);return tc;}
 if(R?.item&&itemArt[id]){x.drawImage(itemArt[id],8,8,32,32);iconCache[id]=c.toDataURL();return iconCache[id];}
 if(R&&!R.item&&R.kind!=='cross'&&R.kind!=='torch'){
  const s=15,cx=24,y0=5;
  const top=tileCanvas(faceTile(R,2)),side=tileCanvas(faceTile(R,5)),side2=tileCanvas(faceTile(R,0));
  const h=s*1.05;
  x.setTransform(s/16,s/32,-s/16,s/32,cx,y0);x.drawImage(top,0,0);
  x.setTransform(s/16,s/32,0,h/16,cx-s,y0+s/2);x.drawImage(side,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,30,0.28)';x.fillRect(0,0,16,16);x.globalCompositeOperation='source-over';
  x.setTransform(s/16,-s/32,0,h/16,cx,y0+s);x.drawImage(side2,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,20,0.45)';x.fillRect(0,0,16,16);x.globalCompositeOperation='source-over';
  x.setTransform(1,0,0,1,0,0);
 }else if(R&&!R.item){
  x.drawImage(tileCanvas(R.tiles[1]),8,8,32,32);
 }else{
  const t=cnv(16,16),tx=t.getContext('2d');
  if(R?.armor){const c=({leather:'#a8794f',golden:'#f3c545',copper:'#bc815e',netherite:'#59525d',chainmail:'#a4a9ac',turtle:'#6a9b43'})[R.material]||(R.name.startsWith('Diamond')?'#58d7cd':'#c7d0d4'),d=R.name.startsWith('Diamond')?'#247a78':'#555457';tx.fillStyle=d;const shape=R.armor==="helmet"?[[3,3,10,8],[3,11,3,2],[10,11,3,2]]:R.armor==="chestplate"?[[1,3,14,5],[4,7,8,7]]:R.armor==="leggings"?[[3,3,10,5],[3,8,4,6],[9,8,4,6]]:[[3,5,4,8],[9,5,4,8],[2,11,6,3],[8,11,6,3]];for(const [a,b,w,h] of shape){tx.fillStyle=d;tx.fillRect(a,b,w,h);tx.fillStyle=c;tx.fillRect(a+1,b+1,Math.max(1,w-2),Math.max(1,h-2));}}else if(id===100){[[5,5],[6,4],[7,5],[8,4],[9,5],[5,6],[6,6],[7,6],[8,6],[9,6],[10,6],[6,7],[7,7],[8,7],[9,7],[7,8],[8,8]].forEach(p=>px(tx,p[0],p[1],36,36,40));px(tx,6,5,80,80,88);px(tx,8,5,70,70,78);}
  else if(id===101){tx.fillStyle='#e8b83a';tx.fillRect(3,8,10,4);tx.fillStyle='#ffd85e';tx.fillRect(3,7,10,2);tx.fillStyle='#fff0a8';tx.fillRect(4,7,3,1);tx.fillStyle='#b8862a';tx.fillRect(3,11,10,1);}
  else if(id===102){[[7,3],[6,4],[7,4],[8,4],[9,4],[5,5],[6,5],[7,5],[8,5],[9,5],[10,5],[6,6],[7,6],[8,6],[9,6],[7,7],[8,7],[7,8]].forEach(p=>px(tx,p[0],p[1],72,226,210));px(tx,6,4,190,255,248);px(tx,7,4,150,250,240);px(tx,8,6,50,190,176);px(tx,7,7,56,200,186);}
  else if(id===103){for(let i=0;i<9;i++){px(tx,4+i,11-i,124,94,56);px(tx,5+i,11-i,96,72,42);}}
  else if(id>=4800&&R?.item&&!R.tool&&!R.weapon){const n=R.mc||'';if(n.includes('bucket')){tx.fillStyle='#777e83';tx.fillRect(3,4,10,10);tx.clearRect(5,12,6,2);tx.fillStyle='#c9d0d1';tx.fillRect(4,3,8,3);tx.fillRect(4,6,2,6);if(n!=='bucket'){tx.fillStyle=n.includes('lava')?'#ef7124':'#3c83cc';tx.fillRect(5,5,6,5);}}else if(n==='bow'||n==='crossbow'){tx.strokeStyle='#9c6f38';tx.lineWidth=2;tx.beginPath();tx.moveTo(3,13);tx.quadraticCurveTo(14,14,13,3);tx.stroke();tx.strokeStyle='#c5c9c9';tx.lineWidth=1;tx.beginPath();tx.moveTo(3,13);tx.lineTo(13,3);tx.stroke();}else if(n==='shield'){tx.fillStyle='#777e83';tx.fillRect(3,2,10,11);tx.fillRect(6,13,4,2);tx.fillStyle='#946b42';tx.fillRect(5,4,6,8);}else if(R.food){tx.fillStyle=n.includes('golden')?'#e5b52c':n.includes('cooked')||n==='bread'?'#b98143':'#bd4c39';tx.fillRect(4,5,8,7);tx.fillRect(6,3,4,2);tx.fillRect(6,12,4,2);tx.fillStyle='#e9c78d';tx.fillRect(5,6,2,2);}else{tx.fillStyle='#9ea9ad';tx.fillRect(5,4,6,8);tx.fillStyle='#dce2dc';tx.fillRect(6,5,4,2);tx.fillStyle='#656c70';tx.fillRect(6,11,4,2);}}
  else if(id>=104){const mat=({wooden:'#9c7341',stone:'#8b9094',copper:'#c47c51',iron:'#d8e0e2',golden:'#f0c846',diamond:'#4ee0d2',netherite:'#5b505d'})[R.material]||(R.name.startsWith('Diamond')?'#4ee0d2':R.name.startsWith('Iron')?'#d8e0e2':R.name.startsWith('Stone')?'#8b9094':'#9c7341');const edge='#2a2420';if(id<=106||id===124||id===125){if(id===104){tx.fillStyle='#2a6e2f';tx.fillRect(7,2,2,2);tx.fillStyle='#c93438';tx.fillRect(4,4,8,7);tx.fillRect(5,11,6,2);tx.fillStyle='#f4787a';tx.fillRect(5,5,2,2);}else{const meat=id===105?'#c85a56':'#7b4228',hi=id===105?'#e48b86':'#a6633c';tx.fillStyle=edge;tx.fillRect(3,5,10,6);tx.fillStyle=meat;tx.fillRect(4,6,8,4);tx.fillStyle=hi;tx.fillRect(5,7,4,1);tx.fillStyle='#efe3cc';tx.fillRect(10,6,2,2);}}else if(id===113){tx.fillStyle='#788286';tx.fillRect(3,6,10,5);tx.fillStyle='#cdd6d8';tx.fillRect(3,5,10,4);tx.fillStyle='#f4f8f8';tx.fillRect(4,5,4,1);}else{const nm=(R.mc||R.name).toLowerCase();const stick=(a,b)=>{px(tx,a,b,96,68,36);px(tx,a+1,b,128,94,52);};if(nm.includes('sword')){for(let i=0;i<7;i++){px(tx,7+i,8-i,40,40,44);tx.fillStyle=mat;tx.fillRect(7+i,7-i,2,2);}tx.fillStyle='#6e4f2b';tx.fillRect(4,8,4,2);tx.fillRect(6,10,2,2);px(tx,3,12,96,68,36);px(tx,4,11,128,94,52);}else if(nm.includes('pickaxe')){for(let i=2;i<=9;i++)stick(i,14-i);tx.fillStyle=mat;tx.fillRect(4,2,7,2);tx.fillRect(10,3,2,3);tx.fillRect(11,5,2,4);px(tx,3,3,130,130,130);}else if(nm.includes('axe')){for(let i=2;i<=9;i++)stick(i,14-i);tx.fillStyle=mat;tx.fillRect(7,2,5,3);tx.fillRect(8,5,5,4);tx.fillRect(10,3,3,3);}else if(nm.includes('shovel')){for(let i=2;i<=8;i++)stick(i,14-i);tx.fillStyle=mat;tx.fillRect(9,2,4,4);tx.fillRect(10,1,3,2);tx.fillRect(8,3,3,4);}else if(nm.includes('hoe')){for(let i=2;i<=9;i++)stick(i,14-i);tx.fillStyle=mat;tx.fillRect(5,2,7,2);tx.fillRect(10,4,2,2);}else{for(let i=2;i<=9;i++)stick(i,14-i);tx.fillStyle=mat;tx.fillRect(8,3,4,4);}}}
  x.drawImage(t,8,8,32,32);
 }
 iconCache[id]=c.toDataURL();return iconCache[id];
}

/* ============================== AUDIO ============================== */
const A={ctx:null,master:null,sfxG:null,musG:null,lp:null,noiseBuf:null,muted:false,nextNote:0,noteIdx:4};
function aInit(){
 if(A.ctx)return;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  A.ctx=new Ctx();
  A.master=A.ctx.createGain();A.master.gain.value=A.muted?0:.9;
  A.lp=A.ctx.createBiquadFilter();A.lp.type='lowpass';A.lp.frequency.value=18000;
  A.master.connect(A.lp);A.lp.connect(A.ctx.destination);
  A.sfxG=A.ctx.createGain();A.sfxG.gain.value=CFG.sfx;A.sfxG.connect(A.master);
  A.musG=A.ctx.createGain();A.musG.gain.value=CFG.mus*.55;A.musG.connect(A.master);
  const len=A.ctx.sampleRate;A.noiseBuf=A.ctx.createBuffer(1,len,A.ctx.sampleRate);
  const d=A.noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  A.delay=A.ctx.createDelay(1);A.delay.delayTime.value=.42;
  A.fb=A.ctx.createGain();A.fb.gain.value=.32;
  A.dlp=A.ctx.createBiquadFilter();A.dlp.type='lowpass';A.dlp.frequency.value=1400;
  A.send=A.ctx.createGain();A.send.gain.value=.3;
  A.send.connect(A.delay);A.delay.connect(A.dlp);A.dlp.connect(A.fb);A.fb.connect(A.delay);A.dlp.connect(A.musG);
  A.nextNote=A.ctx.currentTime+.8;
 }catch(e){}
}
function aResume(){if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume();}
function aTone(f,o){
 if(!A.ctx||A.muted)return;o=o||{};
 const t=(o.at||A.ctx.currentTime),dur=o.dur||.15;
 const osc=A.ctx.createOscillator(),g=A.ctx.createGain();
 osc.type=o.type||'sine';osc.frequency.setValueAtTime(f,t);
 if(o.slide)osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.slide),t+dur);
 g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(o.vol||.2,t+(o.attack||.008));
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 osc.connect(g);g.connect(o.bus||A.sfxG);
 if(o.echo)g.connect(A.send);
 osc.start(t);osc.stop(t+dur+.05);
}
function aNoise(dur,o){
 if(!A.ctx||A.muted)return;o=o||{};
 const t=(o.at||A.ctx.currentTime);
 const src=A.ctx.createBufferSource();src.buffer=A.noiseBuf;src.loop=true;
 const f=A.ctx.createBiquadFilter();f.type=o.ftype||'bandpass';f.frequency.setValueAtTime(o.freq||800,t);
 if(o.fslide)f.frequency.exponentialRampToValueAtTime(Math.max(40,o.fslide),t+dur);
 f.Q.value=o.q||1;
 const g=A.ctx.createGain();g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(o.vol||.2,t+.006);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 src.connect(f);f.connect(g);g.connect(o.bus||A.sfxG);
 src.start(t);src.stop(t+dur+.05);
}
const CLS_F={stone:420,grass:560,sand:1000,wood:260,leaf:2300,glass:1900,snow:850};
const S={
 click(){aTone(900,{dur:.05,type:'square',vol:.08});},
 dig(cls){aNoise(.06,{freq:CLS_F[cls]||500,vol:.16,q:1.4});},
 break(cls){aNoise(.14,{freq:(CLS_F[cls]||500)*.8,vol:.3,q:1});aTone(95,{dur:.1,type:'triangle',vol:.14,slide:60});if(cls==='glass')aTone(1600,{dur:.2,type:'triangle',vol:.12,slide:900});},
 place(cls){aTone(150,{dur:.09,type:'triangle',vol:.24,slide:75});aNoise(.04,{freq:(CLS_F[cls]||500)*1.4,vol:.1});},
 step(cls){aNoise(.05,{freq:(CLS_F[cls]||500)*1.2,vol:.07,q:1.2});},
 jump(){aNoise(.08,{freq:600,vol:.06});},
 land(){aNoise(.09,{freq:300,vol:.2});aTone(72,{dur:.09,type:'sine',vol:.16});},
 hurt(){aTone(290,{dur:.24,type:'sawtooth',vol:.24,slide:110});aNoise(.14,{freq:500,vol:.14});},
 death(){[220,180,140,98].forEach((f,i)=>aTone(f,{dur:.3,type:'sawtooth',vol:.16,at:A.ctx?A.ctx.currentTime+i*.13:0}));},
 splash(){aNoise(.32,{freq:950,vol:.26,fslide:300,ftype:'lowpass'});},
 xp(){aTone(740,{dur:.1,vol:.16});aTone(1180,{dur:.16,vol:.14,at:A.ctx?A.ctx.currentTime+.06:0});},
 level(){[523,659,784,1047].forEach((f,i)=>aTone(f,{dur:.24,type:'triangle',vol:.16,at:A.ctx?A.ctx.currentTime+i*.09:0,echo:true}));},
 quest(){[392,523,659,784,1047].forEach((f,i)=>aTone(f,{dur:.3,type:'triangle',vol:.15,at:A.ctx?A.ctx.currentTime+i*.1:0,echo:true}));aNoise(.5,{freq:3000,vol:.04,ftype:'highpass'});},
 craft(){aTone(180,{dur:.08,type:'triangle',vol:.22});aNoise(.05,{freq:420,vol:.14});},
 oink(){aTone(230,{dur:.1,type:'sawtooth',vol:.12,slide:170});aTone(180,{dur:.12,type:'sawtooth',vol:.1,slide:130,at:A.ctx?A.ctx.currentTime+.11:0});},
 bonk(){aTone(160,{dur:.08,type:'square',vol:.2});aNoise(.05,{freq:320,vol:.14});},
 poof(){aNoise(.22,{freq:1300,vol:.16,fslide:400});},
 deny(){aTone(120,{dur:.12,type:'square',vol:.14});},
 firework(){aNoise(.4,{freq:2200,vol:.14,fslide:600});aTone(600,{dur:.3,vol:.08,slide:1200});}
};
const PENT_DAY=[261.6,293.7,329.6,392,440,523.3,587.3,659.3,784,880];
const PENT_NIGHT=[220,246.9,261.6,329.6,392,440,523.3];
let sunBeat=0;
function musicTick(){
 if(!A.ctx||A.muted||CFG.mus<=0||ST!=='playing'||uiOpen)return;
 const t=A.ctx.currentTime;if(t<A.nextNote)return;
 const tune=[64,67,69,0,67,64,62,0,60,0,64,67,72,0,0,0,69,72,74,0,72,69,67,0,64,62,60,0,0,0,0,0];
 const i=sunBeat++%32,k=tune[i];A.nextNote=t+(i===31?12:.29);
 if(k){const f=440*2**((k-69)/12);aTone(f,{dur:.55,vol:.13,attack:.014,bus:A.musG});aTone(f*2,{dur:.18,vol:.025,bus:A.musG})}
 if(i%8===0)aTone([261.63,220,174.61,196][i/8],{dur:.72,vol:.07,bus:A.musG});
}
function setMute(m){
 A.muted=m;
 if(A.ctx)A.master.gain.setTargetAtTime(m?0:.9,A.ctx.currentTime,.02);
 $('bSnd').classList.toggle('off',m);
 $('sndLbl').innerHTML=m?'SND<br>OFF':'SND<br>ON';
}

/* ============================== THREE SETUP ============================== */
let renderer,scene,camera,mats={},hemi,sunLight,moonLight,skyMesh,skyU,sunSpr,sunGlowSpr,moonSpr,starGroup,starMat,
 cloudGroup,clouds=[],cloudMat,torchLights=[],highlight,crackMesh,crackMat,handGroup,handBaseX=.45,
 partPoints,partPos,partCol,partGeo;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function initThree(){
 const canvas=$('c');
 renderer=new THREE.WebGLRenderer({canvas,antialias:!MOBILE,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,MOBILE?1.5:2));
 renderer.setSize(innerWidth,innerHeight);
 if('ACESFilmicToneMapping' in THREE){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;}
 if('SRGBColorSpace' in THREE)renderer.outputColorSpace=THREE.SRGBColorSpace;
 else if('sRGBEncoding' in THREE)renderer.outputEncoding=THREE.sRGBEncoding;
 scene=new THREE.Scene();
 scene.fog=new THREE.Fog(0x7ba4ff,30,120);
 camera=new THREE.PerspectiveCamera(CFG.fov,innerWidth/innerHeight,.08,900);
 camera.rotation.order='YXZ';
 scene.add(camera);
 hemi=new THREE.HemisphereLight(0xcbe2ff,0x5f513c,.92);scene.add(hemi);
 sunLight=new THREE.DirectionalLight(0xfff4d6,1.18);scene.add(sunLight);scene.add(sunLight.target);
 moonLight=new THREE.DirectionalLight(0x8899ff,.15);scene.add(moonLight);scene.add(moonLight.target);
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.enabled=false;
 sunLight.castShadow=false;sunLight.shadow.mapSize.set(2048,2048);Object.assign(sunLight.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:5,far:170});sunLight.shadow.camera.updateProjectionMatrix();sunLight.shadow.bias=-.00035;sunLight.shadow.normalBias=.06;
 mats.opaque=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,side:THREE.FrontSide});
 mats.cutout=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.4,side:THREE.DoubleSide});
 for(const mat of [mats.opaque,mats.cutout]){mat.onBeforeCompile=sh=>{sh.uniforms.nexusDay=voxelDay;sh.vertexShader='attribute vec2 voxelLight; varying vec2 vVoxelLight;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvVoxelLight=voxelLight;');sh.fragmentShader='uniform float nexusDay; varying vec2 vVoxelLight;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat vl=max(vVoxelLight.x*nexusDay,vVoxelLight.y); diffuseColor.rgb*=0.045+0.955*pow(clamp(vl,0.0,1.0),1.5);');};mat.customProgramCacheKey=()=> 'nexus-voxel-light-28.5';}
 mats.water=new THREE.MeshPhongMaterial({map:waterTex,color:0xdff4ff,vertexColors:true,transparent:true,opacity:.76,depthWrite:false,side:THREE.DoubleSide,shininess:145,specular:0xeaf9ff});
 mats.water.onBeforeCompile=shader=>{shader.uniforms.terraTime=terraTime;shader.vertexShader='varying vec3 terraWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n terraWorld=(modelMatrix*vec4(position,1.0)).xyz;');shader.fragmentShader='uniform float terraTime; varying vec3 terraWorld;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n float w1=sin(terraWorld.x*2.2+terraWorld.z*1.1+terraTime*1.9); float w2=cos(terraWorld.z*3.4-terraWorld.x*.9+terraTime*2.3); float w3=sin((terraWorld.x+terraWorld.z)*4.6-terraTime*1.4); normal=normalize(normal+vec3((w1+w3*.45)*.14,w2*.08,(w2+w3*.45)*.13)); float fres=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.8); diffuseColor.rgb=mix(diffuseColor.rgb*(0.91+w1*.07+w2*.05),vec3(0.76,0.92,1.0),clamp(fres*.38,0.0,0.42));');};

 mats.water.customProgramCacheKey=()=>"realistic-water-v2";
 mats.emissive=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.4});
 // sky
 skyU={terraTime,cloudCover:{value:1},storm:{value:0},top:{value:new THREE.Color(.24,.56,.98)},hor:{value:new THREE.Color(.67,.865,1)},sunDir:{value:V3(1,0,0)},sunCol:{value:new THREE.Color(1,.9,.7)},glow:{value:1}};
 const skyMat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,depthTest:false,
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform vec3 top,hor,sunCol;uniform vec3 sunDir;uniform float glow,terraTime,cloudCover,storm;varying vec3 vD;
 float hash(vec2 p){return fract(sin(dot(p,vec2(128.4,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){return noise(p)*.55+noise(p*2.03)*.27+noise(p*4.11)*.12+noise(p*8.3)*.06;}
 void main(){vec3 d=normalize(vD);float h=max(d.y,0.0);float dusk=clamp(1.0-abs(sunDir.y)*3.2,0.0,1.0);vec3 c=mix(hor,top,pow(h,.46));vec3 warm=vec3(1.0,0.48,0.22)*dusk*pow(1.0-h,3.2)*0.42;c+=warm;if(d.y<0.)c=mix(hor,hor*.48,min(-d.y*3.2,1.));float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,420.)*1.05+pow(s,36.)*.24+pow(s,7.)*.11)*glow;if(h>.012&&cloudCover>.1){vec2 p=d.xz/(h+.18)*2.6+vec2(terraTime*.0055,terraTime*.0018);float f=fb(p);float detail=fb(p*2.15-vec2(terraTime*.002,0.));float density=smoothstep(.46-storm*.24,.70-storm*.16,f*.8+detail*.2)*smoothstep(.012,.16,h);float shade=fb(p+sunDir.xz*.16);vec3 baseCloud=mix(vec3(.08,.11,.17),vec3(.98,.97,.94),clamp(sunDir.y*2.2+.28,.06,1.));vec3 rimCloud=mix(baseCloud,sunCol,dusk*0.42*pow(s,2.5));vec3 cloudCol=mix(rimCloud*.60,rimCloud*1.16,smoothstep(.26,.78,shade));c=mix(c,cloudCol,density*.90);}gl_FragColor=vec4(c,1.);}`});
 skyMesh=new THREE.Mesh(new THREE.SphereGeometry(480,24,14),skyMat);
 skyMesh.renderOrder=-100;skyMesh.frustumCulled=false;scene.add(skyMesh);
 // stars
 const sn=MOBILE?450:800,sp=new Float32Array(sn*3);
 for(let i=0;i<sn;i++){const th=rnd()*Math.PI*2,ph=Math.acos(rnd()*2-1),r=440;
  sp[i*3]=r*Math.sin(ph)*Math.cos(th);sp[i*3+1]=r*Math.cos(ph);sp[i*3+2]=r*Math.sin(ph)*Math.sin(th);}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
 starMat=new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false,depthTest:true});
 const stars=new THREE.Points(sg,starMat);stars.renderOrder=-95;stars.frustumCulled=false;
 starGroup=new THREE.Group();starGroup.add(stars);scene.add(starGroup);
 // sun & moon
 function spr(tex,scale,blend){const m=new THREE.SpriteMaterial({map:tex,fog:false,depthTest:true,depthWrite:false,transparent:true,blending:blend||THREE.NormalBlending});
  const s=new THREE.Sprite(m);s.scale.set(scale,scale,1);s.renderOrder=-90;s.frustumCulled=false;scene.add(s);return s;}
 sunSpr=spr(sunTex,52);sunGlowSpr=spr(glowTex,190,THREE.AdditiveBlending);moonSpr=spr(moonTex,30);
 // clouds
 cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.84,fog:false,depthWrite:false});
 cloudGroup=new THREE.Group();scene.add(cloudGroup);
 const cg=new THREE.BoxGeometry(1,1,1);
 const ncl=MOBILE?16:26;
 for(let i=0;i<ncl;i++){const m=new THREE.Mesh(cg,cloudMat);
  m.scale.set(12+Math.floor(rnd()*16),2,10+Math.floor(rnd()*14));
  m.position.set((rnd()-.5)*560,196+Math.floor(rnd()*3)*2,(rnd()-.5)*560);
  m.userData.vx=1+rnd()*.8;cloudGroup.add(m);clouds.push(m);}
 // highlight & crack
 highlight=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),
  new THREE.LineBasicMaterial({color:0x000000,transparent:true,opacity:.48}));
 highlight.visible=false;highlight.renderOrder=3;scene.add(highlight);
 crackMat=new THREE.MeshBasicMaterial({map:crackTexs[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 crackMesh=new THREE.Mesh(new THREE.BoxGeometry(1.002,1.002,1.002),crackMat);
 crackMesh.visible=false;crackMesh.renderOrder=2;scene.add(crackMesh);
 // torch light pool
 const pool=MOBILE?4:6;
 for(let i=0;i<pool;i++){const l=new THREE.PointLight(0xffb050,0,11,2);scene.add(l);torchLights.push(l);}
 // particles
 const PMAX=MOBILE?240:400;
 partGeo=new THREE.BufferGeometry();
 partPos=new Float32Array(PMAX*3);partCol=new Float32Array(PMAX*3);
 partGeo.setAttribute('position',new THREE.BufferAttribute(partPos,3).setUsage(THREE.DynamicDrawUsage));
 partGeo.setAttribute('color',new THREE.BufferAttribute(partCol,3).setUsage(THREE.DynamicDrawUsage));
 partGeo.setDrawRange(0,0);
 partPoints=new THREE.Points(partGeo,new THREE.PointsMaterial({size:.14,vertexColors:true}));
 partPoints.frustumCulled=false;scene.add(partPoints);
 // hand
 handGroup=new THREE.Group();camera.add(handGroup);
 initTerra();layoutHand();
}
function layoutHand(){
 const halfW=Math.tan(camera.fov*Math.PI/360)*camera.aspect*.75;
 handBaseX=Math.min(.45,halfW*.72);
}

/* ============================== WORLD ============================== */
const chunks=new Map(),buckets=new Map();
const ckey=(cx,cz)=>cx+","+cz;
function isSolid(id){return !!REG[id]&&REG[id].solid;}
function isOpaque(id){const r=REG[id];return isSolid(id)&&id!==8&&id!==10&&!r.transparent&&(!r.shape||r.shape==='cube');}
function ensureData(cx,cz){
 const k=ckey(cx,cz);let r=chunks.get(k);
 if(r)return r;
 const g=genChunk(cx,cz);
 r={cx,cz,data:g.data,maxY:g.maxY,meshes:[],emitters:[],built:false};
 chunks.set(k,r);wakeFluidChunk(r);return r;
}
function genChunk(cx,cz){
 const data=new Uint16Array(CH*CH*DEPTH);let maxY=MIN_Y;
 // Precompute vertical distributions outside the block loop.
 const oreWeights=[];if(terrainProfile>=7)for(let y=MIN_Y;y<WH;y++){const tri=(lo,peak,hi)=>y<lo||y>hi?0:Math.max(.08,y<=peak?(y-lo)/Math.max(1,peak-lo):(hi-y)/Math.max(1,hi-peak));for(let mountain=0;mountain<2;mountain++){const weights=[['coal_ore',.020*Math.max(tri(0,96,192),tri(128,256,319))],['copper_ore',.024*tri(-16,48,112)],['iron_ore',.022*Math.max(tri(-64,16,96),tri(80,232,319))],['gold_ore',.010*tri(-64,-16,32)],['lapis_ore',.008*tri(-64,0,64)],['redstone_ore',.017*tri(-64,-59,15)],['diamond_ore',.006*tri(-64,-59,16)],['emerald_ore',mountain?.004*tri(-16,236,319):0]];oreWeights.push(weights.map(([name,w])=>[MC_IDS[y<0?'deepslate_'+name:name]||MC_IDS[name],w]).filter(([id,w])=>id&&w>0));}}
 const cols=[];
 for(let gx=-2;gx<18;gx++)for(let gz=-2;gz<18;gz++)cols[(gx+2)*20+(gz+2)]=columnInfo(cx*16+gx,cz*16+gz);
 const put=(wx,y,wz,id,onlyAir)=>{const lx=wx-cx*16,lz=wz-cz*16;
  if(lx<0||lx>15||lz<0||lz>15||y<MIN_Y+1||y>=WH)return;
  const i=(lx*16+lz)*DEPTH+y-MIN_Y;if(onlyAir&&data[i])return;
  data[i]=id;if(id&&y>maxY)maxY=y;};
 for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){
  const wx=cx*16+lx,wz=cz*16+lz,info=cols[(lx+2)*20+(lz+2)],h=info.h,b=info.b;
  const beach=h>=WATER_Y-1&&h<=WATER_Y+1&&b!==4;
  // Stable, seed-based sediment patches. The saved edit layer still wins.
  const submerged=h<WATER_Y,depth=WATER_Y-h,sediment=submerged?n2(wx*.045+813,wz*.045-217):0;
  const seabed=!submerged?0:depth<=3?5:sediment<.34?(MC_IDS.clay||2):sediment<.58?(MC_IDS.gravel||3):sediment<.77?5:3;
  const base=(lx*16+lz)*DEPTH-MIN_Y;
  for(let y=MIN_Y;y<=h;y++){
   let id;
   if(y===MIN_Y||(y===MIN_Y+1&&h3(wx,y,wz)<.5))id=18;
   else{
    if((y<0?y>=MIN_Y+4:y>=4)&&(n3(wx*.08,y*.1,wz*.08)>(y<0?.70:.66)||(terrainProfile>=3&&Math.abs(n3(wx*.026+74,y*.048,wz*.026)-.5)<.037&&n3(wx*.038,y*.031+91,wz*.038)>.53))&&!(h<WATER_Y+2&&y>h-4)&&(legacyTerrain||y<h-1))continue;
    if(y===h){
     if(submerged)id=seabed;else if(b===2||beach)id=5;else if(b===4)id=h>=(terrainProfile>=7?132:terrainProfile>=3?83:34)?26:3;else if(b===3)id=20;else id=1;
    }else if(y>=h-3){
     if(submerged)id=seabed===5?(y>=h-1?5:6):seabed===MC_IDS.clay&&y>=h-1?seabed:3;else if(b===2)id=y>=h-1?5:6;else if(beach)id=5;else if(b===4)id=3;else id=2;
    }else{
     id=y<0?(jpTerrain?MC_IDS.deepslate:27):3;const r=terrainProfile>=4?h3(Math.floor(wx/3),Math.floor(y/2),Math.floor(wz/3))+(h3(wx,y,wz)-.5)*.008:h3(wx,y,wz);
     if(terrainProfile>=7){
      let v=r;for(const [ore,p] of oreWeights[(y-MIN_Y)*2+(b===4?1:0)]){if(v<p){id=ore;break;}v-=p;}
     }else if(r<.012&&y<44)id=14;else if(r<.019&&y<28)id=15;else if(r<.023&&y<16)id=16;else if(r<(y<-32?.035:.0255)&&y<10)id=17;
     if(jpTerrain&&y<0){const ores={14:'deepslate_coal_ore',15:'deepslate_iron_ore',16:'deepslate_gold_ore',17:'deepslate_diamond_ore'};if(ores[id])id=MC_IDS[ores[id]]||id;else if((terrainProfile<7||id===MC_IDS.deepslate||id===27)&&(b===3||b===4)&&y>-48&&n2(wx*.025+71,wz*.025+13)>.56){id=n3(wx*.06,y*.065,wz*.06)>.49?MC_IDS.packed_ice:MC_IDS.calcite;}}
    }
   }
   data[base+y]=id;if(y>maxY)maxY=y;
  }
  if(h<WATER_Y){for(let y=h+1;y<=WATER_Y;y++)data[base+y]=19;if(WATER_Y>maxY)maxY=WATER_Y;}
 }
 for(let gx=-2;gx<18;gx++)for(let gz=-2;gz<18;gz++){
  const wx=cx*16+gx,wz=cz*16+gz,info=cols[(gx+2)*20+(gz+2)],h=info.h,b=info.b;
  if(h<=WATER_Y+1||h>(terrainProfile>=7?159:terrainProfile>=3?110:58))continue;
  const beach=h>=WATER_Y-1&&h<=WATER_Y+1&&b!==4;
  const r=h2(wx*5+3,wz*5+17);
  const dens=terrainProfile>=4?(b===1?.018:b===0?.005:b===3?.007:0):b===1?(terrainProfile>=3?.024:legacyTerrain?.03:.052):b===0?.006:b===3?.012:0;
  let spaced=true;if(terrainProfile>=4&&dens&&r<dens){for(let ox=-3;ox<=3;ox++)for(let oz=-3;oz<=3;oz++){if(!ox&&!oz)continue;if(ox*ox+oz*oz>12)continue;let other=h2((wx+ox)*5+3,(wz+oz)*5+17);if(other<r)spaced=false;}}
  if(dens&&r<dens&&!beach&&spaced){
   const th=(terrainProfile>=4?5:4)+Math.floor(h2(wx*7+1,wz*7+9)*3);
   for(let dy=-2;dy<=1;dy++){const ly=h+th+dy,rad=dy<0?2:1;
    for(let ox=-rad;ox<=rad;ox++)for(let oz=-rad;oz<=rad;oz++){
     if(Math.abs(ox)===rad&&Math.abs(oz)===rad&&(dy>=0||h3(wx+ox,ly,wz+oz)<.5))continue;
     put(wx+ox,ly,wz+oz,8,true);}}
   for(let y=h+1;y<=h+th;y++)put(wx,y,wz,7,false);
   put(wx,h,wz,2,false);
  }else if(b===2&&h2(wx*9+1,wz*9+5)<.008){
   const ch=2+Math.floor(h2(wx*3,wz*3)*2);
   for(let y=h+1;y<=h+ch;y++)put(wx,y,wz,21,true);
  }else if(gx>=0&&gx<16&&gz>=0&&gz<16&&(b===0||b===1)){
   const rf=h2(wx*11+7,wz*11+3);
   if(rf<.015)put(wx,h+1,wz,rf<.0075?23:24,true);
   else if(rf<(legacyTerrain?.09:.24))put(wx,h+1,wz,25,true);
  }
 }
 if(terrainProfile>=3){
  const spacing=96;for(let rx=Math.floor((cx*16-20)/spacing);rx<=Math.floor((cx*16+35)/spacing);rx++)for(let rz=Math.floor((cz*16-20)/spacing);rz<=Math.floor((cz*16+35)/spacing);rz++){
   const sx=rx*spacing+16+Math.floor(h2(rx*13+514,rz*17)*56),sz=rz*spacing+16+Math.floor(h2(rx*13+515,rz*17)*56),ground=columnInfo(sx,sz),y=ground.h+1;
   if(ground.h<=WATER_Y+1||ground.h>(terrainProfile>=7?97:48)||h2(rx+715,rz-125)<.28)continue;
   const cabin=h2(rx-317,rz+519)>.46;let flat=true;for(let a=-3;a<=3;a+=3)for(let b=-3;b<=3;b+=3)if(Math.abs(columnInfo(sx+a,sz+b).h-ground.h)>3)flat=false;if(!flat)continue;
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const wx=sx+a,wz=sz+b,local=columnInfo(wx,wz).h;for(let h=local+1;h<y;h++)put(wx,h,wz,4,false);put(wx,y,wz,cabin?9:4,false);for(let h=1;h<=4;h++){const edge=Math.abs(a)===3||Math.abs(b)===3,door=a===0&&b===3&&h<=2,window=h===2&&((Math.abs(a)===3&&b===0)||(Math.abs(b)===3&&a===1));if(cabin){let id=0;if(h===4)id=9;else if(edge&&!door)id=window?10:(Math.abs(a)===3&&Math.abs(b)===3?7:9);put(wx,y+h,wz,id,false);}else if(edge&&h<=2+(h2(wx,wz)>.72?1:0))put(wx,y+h,wz,4,false);}}
   if(cabin)put(sx+2,y+1,sz+2,22,false);
  }
 }
 // Deep Freeze-style cold caves, only profile 5; decorate carved chambers deterministically.
 if(terrainProfile>=5&&jpTerrain){for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){const wx=cx*16+lx,wz=cz*16+lz,inf=cols[(lx+2)*20+(lz+2)];if(inf.b!==3&&inf.b!==4)continue;const base=(lx*16+lz)*DEPTH-MIN_Y;for(let y=-47;y<Math.min(inf.h-5,18);y++){if(n2(wx*.021+71,wz*.021+13)<.53)continue;if(data[base+y]===0&&data[base+y-1]!==0&&data[base+y-1]!==18){let h=h3(wx*7,y*3,wz*7);if(h<.15&&MC_IDS.brittle_ice)data[base+y-1]=MC_IDS.brittle_ice;else if(h<.55&&MC_IDS.packed_ice)data[base+y-1]=MC_IDS.packed_ice;if(h>.94&&MC_IDS.ice_crystal)data[base+y]=MC_IDS.ice_crystal;}else if(data[base+y]===0&&data[base+y+1]!==0&&h3(wx*3,y,wz*3)>.94&&MC_IDS.icicle){data[base+y]=MC_IDS.icicle;}}}}
 if(terrainProfile===6&&MC_IDS.copper_ore){for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){const wx=cx*16+lx,wz=cz*16+lz,base=(lx*16+lz)*DEPTH-MIN_Y;for(let y=-12;y<=Math.min(64,maxY);y++){const id=data[base+y];if(id!==3&&id!==MC_IDS.deepslate)continue;if(h3(Math.floor(wx/3),Math.floor(y/2),Math.floor(wz/3))>.984)data[base+y]=y<0?(MC_IDS.deepslate_copper_ore||MC_IDS.copper_ore):MC_IDS.copper_ore;}}}if(terrainProfile>=6&&MC_IDS.lava){for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){const wx=cx*16+lx,wz=cz*16+lz,base=(lx*16+lz)*DEPTH-MIN_Y;if(n2(wx*.039+109,wz*.039-71)<.56)continue;for(let y=MIN_Y+3;y<=-52;y++){if(data[base+y]===0&&data[base+y-1]!==0)data[base+y]=MC_IDS.lava;}}}
 // Sunmill Vale. The mill, houses and gardens are ordinary editable terrain.
 if(terrainProfile===8&&cx>=-2&&cx<=2&&cz>=-2&&cz<=2){
  const m=MC_IDS,wall=m.white_concrete||12,roof=m.red_terracotta||11,dark=m.spruce_planks||7,sail=m.white_wool||wall;
  const block=(x,y,z,id)=>put(x,y+65,z,id,false);
  for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++){
   if(x< -15||x>29||z< -14||z>23)continue;
   for(let j=1;j<=17;j++)block(x,j,z,0);
   const d=Math.hypot((x-19)*.81,z-10);
   for(let j=-4;j<=0;j++)block(x,j,z,j===0?1:2);
   if(d<5.7){
    block(x,0,z,5);
    if(d<4.8){block(x,-1,z,5);block(x,-2,z,5);block(x,0,z,0)}
    if(d<4.1){block(x,-1,z,19);block(x,-2,z,19)}
   }else if((Math.abs(x-8)<=1&&z>3)||(Math.abs(z-8)<=1&&x<9)||Math.abs(x+4)<=1&&z<9)block(x,0,z,m.dirt_path||2);
   else if(h2(x,z)<.17)block(x,1,z,h2(x+11,z)<.5?25:h2(x,z+11)<.5?23:24);
  }
  const house=(a,b,w,h,paint,top)=>{
   for(let i=-w;i<=w;i++)for(let k=-3;k<=3;k++){
    block(a+i,0,b+k,9);
    for(let j=1;j<=h;j++){
     const edge=Math.abs(i)===w||Math.abs(k)===3;
     let id=!edge?0:Math.abs(i)===w&&Math.abs(k)===3||j===h?7:j===2&&(Math.abs(i)===w?Math.abs(k)===1:Math.abs(i)===w-1)?10:paint;
     if(k===3&&i===0&&j<=2)id=0;
     block(a+i,j,b+k,id);
    }
   }
   for(let i=-w-1;i<=w+1;i++)for(let k=-4;k<=4;k++){
    const y=h+1+w+1-Math.abs(i);
    for(let j=h+1;j<y;j++)if(Math.abs(k)===3)block(a+i,j,b+k,i===0&&j===h+2?13:paint);
    block(a+i,y,b+k,top);
   }
   block(a-1,1,b-2,m.crafting_table||9);block(a+1,1,b-2,m.furnace||4);
   block(a,1,b-2,13);block(a+2,1,b+4,22);
  };
  house(8,0,3,8,wall,roof);house(-4,0,3,4,9,dark);house(21,-4,3,4,wall,roof);
  for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++)if(Math.max(Math.abs(i),Math.abs(k))===4)block(8+i,5,k,dark);
  for(let dir=0;dir<4;dir++)for(let i=1;i<=5;i++){
   const dx=[1,0,-1,0][dir],dy=[0,1,0,-1][dir];
   block(8+dx*i,8+dy*i,5,dark);
   if(i>1)block(8+dx*i-dy,8+dy*i+dx,5,sail);
  }
  block(8,8,5,7);block(8,8,6,m.gold_block||13);
  for(const [x,z,h] of [[-11,6,6],[0,13,5],[14,1,6],[26,16,5],[-2,-9,6],[15,-10,6],[4,21,5],[-9,19,7],[21,21,5],[27,-7,6]]){
   for(let j=h-2;j<=h+1;j++){let r=j<h?2:1;
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.abs(a)+Math.abs(b)<2*r)block(x+a,j,z+b,8)}
   for(let j=1;j<=h;j++)block(x,j,z,7);
  }
  for(let x=2;x<=4;x++)for(let z=1;z<=5;z++){block(x,0,z,2);block(x,1,z,(x+z)%3?24:23)}
  for(let x=12;x<=14;x++)for(let z=6;z<=11;z++)block(x,0,z,9);
  for(const x of [5,11])for(const z of [9,17]){block(x,1,z,7);block(x,2,z,7);block(x,3,z,13);block(x,4,z,dark)}
 }
 const bk=buckets.get(ckey(cx,cz));
 if(bk)for(const [i,id] of bk){data[i]=id;const y=i%DEPTH+MIN_Y;if(id&&y>maxY)maxY=y;}
 return {data,maxY};
}
function getBlock(x,y,z){
 if(!insideWorld(x,z)||y<MIN_Y)return 18;if(y>=WH)return 0;
 const cx=x>>4,cz=z>>4,r=ensureData(cx,cz);
 return r.data[((x&15)*16+(z&15))*DEPTH+y-MIN_Y];
}
function peekBlock(x,y,z){if(!insideWorld(x,z)||y<MIN_Y)return 18;if(y>=WH)return 0;const r=chunks.get(ckey(x>>4,z>>4));return r?r.data[((x&15)*16+(z&15))*DEPTH+y-MIN_Y]:0;}
const dirtyMeshes=new Set();function queueMesh(r){if(r&&(r.built||r.meshPending)){r.meshRevision=(r.meshRevision||0)+1;dirtyMeshes.add(r);}}function processDirty(){const end=performance.now()+4;for(const r of dirtyMeshes){if(chunks.get(ckey(r.cx,r.cz))!==r){dirtyMeshes.delete(r);continue;}if(r.meshPending||!requestNeighbours(r.cx,r.cz))continue;if(!buildMeshes(r))break;dirtyMeshes.delete(r);if(performance.now()>=end)break;}}
const fluidQueue=new Map(),fluidDirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const fluidKind=id=>REG[id]?.fluid||null;
const fluidLevel=id=>REG[id]?.fluidLevel??8;
function fluidAtPoint(x,y,z){
 const bx=Math.floor(x),by=Math.floor(y),bz=Math.floor(z),id=getBlock(bx,by,bz),kind=fluidKind(id);
 if(!kind)return null;
 const height=fluidKind(getBlock(bx,by+1,bz))===kind?1:Math.max(.2,.9-fluidLevel(id)*.095);
 return y-by<height?kind:null;
}
function samplePlayerWater(){
 const {x,y,z}=P.pos,head=fluidAtPoint(x,y+P.eye,z)==='water';
 return {body:!isSpectator()&&(head||fluidAtPoint(x,y+.08,z)==='water'||fluidAtPoint(x,y+.85,z)==='water'),head:!isSpectator()&&head};
}
function syncWaterTouch(){
 if(!TOUCH)return;
 $('tJump').textContent=P.fly?'JUMP':P.inWater?'SWIM ↑':'JUMP';
 $('tUp').classList.toggle('hidden',!P.fly);
 $('tDown').classList.toggle('hidden',!(P.fly||P.inWater));$('tCrawl').classList.toggle('hidden',P.fly||P.inWater);
 $('tDown').textContent=P.fly?'▼':'DIVE';
 if(!P.fly&&!P.inWater){tDownHeld=false;$('tDown').classList.remove('on');}
}
const fluidLoaded=(x,y,z)=>insideWorld(x,z)&&y>MIN_Y&&y<WH&&chunks.has(ckey(x>>4,z>>4));
function queueFluid(x,y,z){if(fluidLoaded(x,y,z)&&fluidQueue.size<12000)fluidQueue.set(x+','+y+','+z,[x,y,z]);}
function aroundFluid(x,y,z){queueFluid(x,y,z);for(const [a,b,c] of fluidDirs)queueFluid(x+a,y+b,z+c);}
function wakeCircuitChunk(r){const edits=buckets.get(ckey(r.cx,r.cz));for(const [i,id] of edits||[]){if(circuitRelevant(id)){const x=r.cx*16+Math.floor(i/DEPTH/16),z=r.cz*16+Math.floor(i/DEPTH)%16,y=i%DEPTH+MIN_Y;circuitWake(x,y,z);}}}
function wakeFluidChunk(r){wakeCircuitChunk(r);wakeCropChunk(r);const edits=buckets.get(ckey(r.cx,r.cz));for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=chunks.get(ckey(r.cx+a,r.cz+b));if(!q)continue;for(const [i,id] of buckets.get(ckey(q.cx,q.cz))||[]){if(!fluidKind(id))continue;const lx=Math.floor(i/DEPTH/16),lz=Math.floor(i/DEPTH)%16;if((a===1&&lx===0)||(a===-1&&lx===15)||(b===1&&lz===0)||(b===-1&&lz===15))aroundFluid(q.cx*16+lx,i%DEPTH+MIN_Y,q.cz*16+lz);}}if(!edits)return;for(const [i,id] of edits){if(fluidKind(id)||id===0){const x=r.cx*16+Math.floor(i/DEPTH/16),z=r.cz*16+Math.floor(i/DEPTH)%16,y=i%DEPTH+MIN_Y;aroundFluid(x,y,z);}}}
function flowTarget(x,y,z){const id=peekBlock(x,y,z),kind=fluidKind(id);if(kind&&fluidLevel(id)===0){if(kind==='lava'&&fluidDirs.some(([a,b,c])=>fluidKind(peekBlock(x+a,y+b,z+c))==='water'))return MC_IDS.obsidian;return id;}
 if(id&&!kind&&REG[id]?.kind!=='cross')return id;
 const above=peekBlock(x,y+1,z),ak=fluidKind(above);let best=8,type=null;
 if(ak){best=Math.max(1,fluidLevel(above));type=ak;}
 for(const [a,_,c] of [fluidDirs[0],fluidDirs[1],fluidDirs[4],fluidDirs[5]]){const nx=x+a,nz=z+c,n=peekBlock(nx,y,nz),k=fluidKind(n);if(!k)continue;const below=peekBlock(nx,y-1,nz);if(!below||REG[below]?.kind==='cross')continue;const level=fluidLevel(n)+(k==='lava'?2:1);if(level<best){best=level;type=k;}}
 if(kind&&type&&kind!==type)return MC_IDS.cobblestone||4;
 if(!type||best>7)return kind?0:id;
 return (type==='water'?5000:5020)+best;
}
let fluidClock=0,fireClock=0;const litTNT=new Map();
function fluidTick(dt){fluidClock+=dt;if(fluidClock<.18)return;fluidClock=0;const end=performance.now()+2;let count=0;for(const [k,p] of fluidQueue){fluidQueue.delete(k);if(fluidLoaded(...p)){const id=flowTarget(...p);if(id!==peekBlock(...p))setBlock(...p,id);}if(++count>=48||performance.now()>end)break;}}
function igniteTNT(h){if(!h||h.id!==MC_IDS.tnt||litTNT.size>=32)return false;const k=stationKey(h);if(!litTNT.has(k)){litTNT.set(k,{x:h.x,y:h.y,z:h.z,left:4});toast('TNT lit — stand back!',{icon:h.id});S.click();}return true;}
function explosiveTick(dt){for(const [k,v] of litTNT){if(peekBlock(v.x,v.y,v.z)!==MC_IDS.tnt){litTNT.delete(k);continue;}v.left-=dt;if(v.left>0)continue;litTNT.delete(k);const {x,y,z}=v;setBlock(x,y,z,0);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let c=-3;c<=3;c++){if(a*a+b*b+c*c>10||!fluidLoaded(x+a,y+b,z+c))continue;let id=peekBlock(x+a,y+b,z+c);if(!id||id===18||id===MC_IDS.obsidian||fluidKind(id))continue;if(id===MC_IDS.tnt){igniteTNT({x:x+a,y:y+b,z:z+c,id});continue;}const st=stationData[[x+a,y+b,z+c].join(',')];if(st&&(st.job||Object.keys(st.items||{}).length))continue;setBlock(x+a,y+b,z+c,0);}const d=Math.hypot(P.pos.x-x-.5,P.pos.y-y-.5,P.pos.z-z-.5);if(d<6)damage(Math.max(0,16*(1-d/6)));spawnBurst(x+.5,y+.5,z+.5,[1,.5,.16],45,1.8,4);S.break('stone');}}
function wakeCropChunk(r){for(const [i,id] of buckets.get(ckey(r.cx,r.cz))||[]){if(cropByID.has(id)||saplingName(id))trackCrop(r.cx*16+Math.floor(i/DEPTH/16),i%DEPTH+MIN_Y,r.cz*16+Math.floor(i/DEPTH)%16,id);else if(isFalling(id))queueFalling(r.cx*16+Math.floor(i/DEPTH/16),i%DEPTH+MIN_Y,r.cz*16+Math.floor(i/DEPTH)%16);}}
function trackCrop(x,y,z,id){trackTree(x,y,z,id);const k=x+','+y+','+z;if(cropByID.has(id)){if(activeCrops.size<4096||activeCrops.has(k))activeCrops.set(k,[x,y,z]);}else activeCrops.delete(k);}
function advanceCrop(x,y,z,id,step=1){const def=cropByID.get(id);if(!def)return false;const age=REG[id].cropAge;return age<def.stages-1&&setBlock(x,y,z,def.start+Math.min(def.stages-1,age+step));}
function cropTick(dt){cropClock+=dt;if(cropClock<3)return;cropClock=0;for(const [key,p] of [...activeCrops].slice(0,128)){activeCrops.delete(key);const [x,y,z]=p;if(!fluidLoaded(x,y,z))continue;const id=peekBlock(x,y,z),def=cropByID.get(id);if(!def)continue;if(peekBlock(x,y-1,z)!==MC_IDS.farmland){setBlock(x,y,z,0);continue;}activeCrops.set(key,p);if(REG[id].cropAge===def.stages-1)continue;let hydrated=false;for(let a=-4;a<=4&&!hydrated;a++)for(let b=-4;b<=4;b++)if(fluidKind(peekBlock(x+a,y-1,z+b))==='water'){hydrated=true;break;}let sky=true;for(let yy=y+1;yy<Math.min(WH,y+32);yy++)if(isOpaque(peekBlock(x,yy,z))){sky=false;break;}if((sky||fluidDirs.some(([a,b,c])=>(REG[peekBlock(x+a,y+b,z+c)]?.light||0)>=9))&&rnd()<(hydrated?.42:.18))advanceCrop(x,y,z,id);}}
function cropInteract(h,id){if(!h||!REG[id]||CFG.mode!=='creative'&&!inv[id])return false;if(id===MC_IDS.bone_meal&&cropByID.has(h.id)){if(advanceCrop(h.x,h.y,h.z,h.id,2+rndi(3))){if(CFG.mode!=='creative')takeItems([[id,1]]);S.place('grass');}return true;}const def=cropBySeed.get(id);if(!def||h.id!==MC_IDS.farmland||h.ny!==1)return false;if(!peekBlock(h.x,h.y+1,h.z)&&setBlock(h.x,h.y+1,h.z,def.start)){if(CFG.mode!=='creative')takeItems([[id,1]]);S.place('grass');}return true;}
function setBlock(x,y,z,id){
 if(!insideWorld(x,z)||y<(CFG.mode==='creative'?MIN_Y:MIN_Y+1)||y>=WH)return false;
 const cx=x>>4,cz=z>>4,r=ensureData(cx,cz);
 const lx=x&15,lz=z&15,i=(lx*16+lz)*DEPTH+y-MIN_Y;
 if(r.data[i]===id)return false;
 const prev=r.data[i];delete stationData[[x,y,z].join(',')];r.data[i]=id;if(id&&y>r.maxY)r.maxY=y;
 const k=ckey(cx,cz);let bk=buckets.get(k);if(!bk){bk=new Map();buckets.set(k,bk);}bk.set(i,id);trackCrop(x,y,z,id);
 const dirty=[r];
 if(lx===0&&insideChunk(cx-1,cz))dirty.push(chunks.get(ckey(cx-1,cz)));if(lx===15&&insideChunk(cx+1,cz))dirty.push(chunks.get(ckey(cx+1,cz)));
 if(lz===0&&insideChunk(cx,cz-1))dirty.push(chunks.get(ckey(cx,cz-1)));if(lz===15&&insideChunk(cx,cz+1))dirty.push(chunks.get(ckey(cx,cz+1)));
 if((lx===0||lx===15)&&(lz===0||lz===15))dirty.push(chunks.get(ckey(cx+(lx===0?-1:1),cz+(lz===0?-1:1))));if(isOpaque(prev)!==isOpaque(id)||(REG[prev]?.light||0)!==(REG[id]?.light||0)){for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)dirty.push(chunks.get(ckey(cx+a,cz+b)));}for(const d of new Set(dirty))queueMesh(d);
 torchT=1;
 if(isFalling(id))queueFalling(x,y,z);if(isFalling(peekBlock(x,y+1,z)))queueFalling(x,y+1,z);if(fluidKind(id)==='water')for(const [a,b,c] of fluidDirs)if(isFalling(peekBlock(x+a,y+b,z+c)))queueFalling(x+a,y+b,z+c);
 if(fluidKind(prev)||fluidKind(id)||fluidDirs.some(([a,b,c])=>fluidKind(peekBlock(x+a,y+b,z+c))))aroundFluid(x,y,z);
 if(circuitRelevant(prev)||circuitRelevant(id))circuitWake(x,y,z);
 return true;
}
function mkT(){return {p:[],n:[],cl:[],u:[],idx:[],l:[]};}
function emitFace(T,x,y,z,f,tile,cs,yTop,light=[1,0]){
 const uv=tile<0?[0,0,1,1]:UVT[tile];
 const UU=[uv[0],uv[2],uv[2],uv[0]],VV=[uv[1],uv[1],uv[3],uv[3]];
 const order=(cs[0]+cs[2]>cs[1]+cs[3])?[1,2,3,1,3,0]:[0,1,2,0,2,3];
 const base=T.p.length/3;T.idx.push(base+order[0],base+order[1],base+order[2],base+order[3],base+order[4],base+order[5]);for(let k=0;k<4;k++){const c=f.c[k];
  T.p.push(x+c[0],y+(yTop&&c[1]===1?(typeof yTop==='number'?yTop:.875):c[1]),z+c[2]);
  T.n.push(f.d[0],f.d[1],f.d[2]);
  T.cl.push(cs[k],cs[k],cs[k]);T.l.push(...light);
  T.u.push(UU[k],VV[k]);}
}
function emitCross(T,x,y,z,tile,light=[1,0]){
 const uv=UVT[tile],UU=[uv[0],uv[2],uv[2],uv[0]],VV=[uv[1],uv[1],uv[3],uv[3]];
 const quads=[[[.15,0,.15],[.85,0,.85],[.85,1,.85],[.15,1,.15]],[[.85,0,.15],[.15,0,.85],[.15,1,.85],[.85,1,.15]]];
 for(const q of quads){const base=T.p.length/3;T.idx.push(base,base+1,base+2,base,base+2,base+3);
  for(const k of [0,1,2,3]){const c=q[k];
   T.p.push(x+c[0],y+c[1],z+c[2]);T.n.push(0,1,0);T.cl.push(.95,.95,.95);T.l.push(...light);T.u.push(UU[k],VV[k]);}}
}
function emitTorch(T,x,y,z){
 const tile=25;
 for(const f of FACES){const cs=[1,1,1,1];
  const uv=UVT[tile],UU=[uv[0],uv[2],uv[2],uv[0]],VV=[uv[1],uv[1],uv[3],uv[3]];
  const base=T.p.length/3;T.idx.push(base,base+1,base+2,base,base+2,base+3);for(const k of [0,1,2,3]){const c=f.c[k];
   T.p.push(x+.4375+c[0]*.125,y+c[1]*.625,z+.4375+c[2]*.125);
   T.n.push(f.d[0],f.d[1],f.d[2]);T.cl.push(1,1,1);T.l.push(1,1);T.u.push(UU[k],VV[k]);}}
}
function aoCalc(wx,y,wz,f,k,sample=getBlock){
 const c=f.c[k],t1=c[f.a1]?1:-1,t2=c[f.a2]?1:-1;
 const bx=wx+f.d[0],by=y+f.d[1],bz=wz+f.d[2];
 const o1=[0,0,0],o2=[0,0,0];o1[f.a1]=t1;o2[f.a2]=t2;
 const s1=isOpaque(sample(bx+o1[0],by+o1[1],bz+o1[2]))?1:0;
 const s2=isOpaque(sample(bx+o2[0],by+o2[1],bz+o2[2]))?1:0;
 if(s1&&s2)return 3;
 const co=isOpaque(sample(bx+o1[0]+o2[0],by+o1[1]+o2[1],bz+o1[2]+o2[2]))?1:0;
 return s1+s2+co;
}
function makeGeo(T){
 if(!T.p.length)return null;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(T.p),3));
 g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(T.n),3));
 g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(T.cl),3));
 g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(T.u),2));if(T.l?.length===T.p.length/3*2)g.setAttribute('voxelLight',new THREE.BufferAttribute(new Float32Array(T.l),2));if(T.idx?.length)g.setIndex(new THREE.BufferAttribute(new (T.p.length/3>65535?Uint32Array:Uint16Array)(T.idx),1));
 return g;
}
function dropMeshes(r){
 for(const m of r.meshes){scene.remove(m);m.geometry.dispose();}
 r.meshes=[];
}
function voxelLightField(r,nearby){
 const W=48,H=Math.max(1,Math.min(DEPTH,r.maxY-MIN_Y+2)),S=W*H,N=W*S;
 const solid=new Uint8Array(N),sky=new Uint8Array(N),block=new Uint8Array(N),sources=Array.from({length:16},()=>[]),skyQ=new Int32Array(N);let tail=0,head=0;
 const at=(x,y,z)=>(x*W+z)*H+y;
 for(let x=0;x<W;x++)for(let z=0;z<W;z++){
  const d=nearby[Math.floor(x/16)*3+Math.floor(z/16)],base=((x&15)*16+(z&15))*DEPTH,off=at(x,0,z);let open=true;
  if(!d){solid.fill(1,off,off+H);continue;}
  for(let y=DEPTH-1;y>=H;y--)if(isOpaque(d[base+y])){open=false;break;}
  for(let y=H-1;y>=0;y--){const id=d[base+y],opaque=isOpaque(id),i=off+y,em=Math.min(15,REG[id]?.light||0);solid[i]=opaque?1:0;if(opaque)open=false;else if(open)sky[i]=15;if(em){block[i]=em;sources[em].push(i);}}
 }
 function neighbours(i,fn){const y=i%H,z=Math.floor(i/H)%W,x=Math.floor(i/S);if(y>0)fn(i-1);if(y<H-1)fn(i+1);if(z>0)fn(i-H);if(z<W-1)fn(i+H);if(x>0)fn(i-S);if(x<W-1)fn(i+S);}
 // Seed only the dark side of a direct-sky boundary, not every outdoor air cell.
 for(let i=0;i<N;i++)if(!solid[i]&&!sky[i]){let lit=false;neighbours(i,j=>{if(sky[j]===15)lit=true;});if(lit){sky[i]=14;skyQ[tail++]=i;}}
 while(head<tail){const i=skyQ[head++],v=sky[i]-1;if(v<=0)continue;neighbours(i,j=>{if(!solid[j]&&!sky[j]){sky[j]=v;skyQ[tail++]=j;}});}
 // Descending light buckets ensure no dim path can overwrite a brighter path.
 for(let k=15;k>=2;k--)for(const i of sources[k]){if(block[i]!==k)continue;neighbours(i,j=>{if(!solid[j]&&block[j]<k-1){block[j]=k-1;sources[k-1].push(j);}});}
 return (wx,y,wz)=>{const x=wx-r.cx*16+16,z=wz-r.cz*16+16,yy=y-MIN_Y;if(yy>=H)return [1,0];if(x<0||x>=W||z<0||z>=W||yy<0)return [0,0];const i=at(x,yy,z);return [sky[i]/15,block[i]/15];};
}
function calcMesh(r,nearby,ao){ const T={o:mkT(),c:mkT(),w:mkT(),e:mkT()};
 const emitters=[], lightAt=voxelLightField(r,nearby);
 const data=r.data,cx=r.cx,cz=r.cz;
 const sample=(x,y,z)=>{if(y<MIN_Y||!insideWorld(x,z))return 18;if(y>=WH)return 0;const d=nearby[((x>>4)-cx+1)*3+((z>>4)-cz+1)];return d?d[((x&15)*16+(z&15))*DEPTH+y-MIN_Y]:0;};
 for(let lx=0;lx<16;lx++)for(let lz=0;lz<16;lz++){
  const base=(lx*16+lz)*DEPTH-MIN_Y,wx=cx*16+lx,wz=cz*16+lz;
  for(let y=MIN_Y;y<=r.maxY;y++){
   const id=data[base+y];if(!id)continue;
   const R=REG[id];if(!R)continue;
   if(R.light)emitters.push(wx,y,wz,R.light);
   if(R.fluid){
    const height=REG[sample(wx,y+1,wz)]?.fluid===R.fluid?1:Math.max(.2,.9-(R.fluidLevel||0)*.095);
    for(const f of FACES){const nx=wx+f.d[0],ny=y+f.d[1],nz=wz+f.d[2],n=sample(nx,ny,nz),Rn=REG[n];
     let show=Rn?.fluid!==R.fluid&&!isOpaque(n);
     if(!show&&f.d[1]===0&&Rn?.fluid===R.fluid){const nH=REG[sample(nx,ny+1,nz)]?.fluid===R.fluid?1:Math.max(.2,.9-(Rn.fluidLevel||0)*.095);if(nH<height-1e-3)show=true;}
     if(show)emitFace(R.fluid==='water'?T.w:T.e,lx,y,lz,f,R.fluid==='water'?-1:R.tiles[1],[f.s,f.s,f.s,f.s],height,R.fluid==='lava'?[0,1]:lightAt(wx,y,wz));}
    continue;
   }
   if(R.kind==='cross'){emitCross(T.c,lx,y,lz,R.tiles[1],lightAt(wx,y,wz));continue;}
   if(R.kind==='torch'){emitTorch(T.e,lx,y,lz);continue;}
   const tgt=(id===8||id===10||R.transparent)?T.c:(R.light?T.e:T.o);
   if(R.shape&&R.shape!=='cube'){mcEmitShape(tgt,lx,y,lz,R,lightAt(wx,y,wz));continue;}
   if(isOpaque(id)&&isOpaque(sample(wx+1,y,wz))&&isOpaque(sample(wx-1,y,wz))&&isOpaque(sample(wx,y+1,wz))&&isOpaque(sample(wx,y-1,wz))&&isOpaque(sample(wx,y,wz+1))&&isOpaque(sample(wx,y,wz-1)))continue;
   for(let fi=0;fi<6;fi++){
    const f=FACES[fi];
    const n=sample(wx+f.d[0],y+f.d[1],wz+f.d[2]);
    if(isOpaque(n))continue;
    if(n===id&&(id===10||R.transparent))continue;
    const tile=faceTile(R,fi);
    let cs;
    if(R.light)cs=[1,1,1,1];
    else if(id===10||!ao)cs=[f.s,f.s,f.s,f.s];
    else{const a0=aoCalc(wx,y,wz,f,0,sample),a1=aoCalc(wx,y,wz,f,1,sample),a2=aoCalc(wx,y,wz,f,2,sample),a3=aoCalc(wx,y,wz,f,3,sample);
     cs=[f.s*AO_L[a0],f.s*AO_L[a1],f.s*AO_L[a2],f.s*AO_L[a3]];}
    emitFace(tgt,lx,y,lz,f,tile,cs,false,lightAt(wx+f.d[0],y+f.d[1],wz+f.d[2]));
   }
  }
 }
return {T,emitters};}
function installMesh(r,result){dropMeshes(r);const {T,emitters}=result,cx=r.cx,cz=r.cz;r.emitters=emitters; const pairs=[[T.o,mats.opaque,0],[T.c,mats.cutout,0],[T.e,mats.emissive,0],[T.w,mats.water,2]];
 for(const [T,mat,ro] of pairs){
  const g=makeGeo(T);if(!g)continue;
  const m=new THREE.Mesh(g,mat);
  m.castShadow=false;m.receiveShadow=false;m.position.set(cx*16,0,cz*16);m.matrixAutoUpdate=false;m.updateMatrix();m.renderOrder=ro;
  scene.add(m);r.meshes.push(m);
 }
 r.built=true;
}

let meshWorkers=[],meshPoolFailed=false;
function resetMeshPool(){for(const w of meshWorkers){w.worker.terminate();if(w.job){w.job.r.meshPending=false;dirtyMeshes.add(w.job.r);}}meshWorkers=[];}
function setupMeshPool(){if(meshWorkers.length||meshPoolFailed)return;try{const source=`const MIN_Y=${MIN_Y},WH=${WH},DEPTH=${DEPTH},WORLD_BORDER=${WORLD_BORDER};const FACES=${JSON.stringify(FACES)},AO_L=${JSON.stringify(AO_L)};let REG,UVT;const insideWorld=${insideWorld.toString()},faceTile=${faceTile.toString()};
${[isSolid,isOpaque,mkT,emitFace,emitCross,emitTorch,aoCalc,mcBoxes,mcEmitShape,voxelLightField,calcMesh].map(f=>f.toString()).join('\n')}
onmessage=e=>{const {r,nearby,ao,registry,uv}=e.data;REG=registry;UVT=uv;const result=calcMesh(r,nearby,ao),trans=[];for(const T of Object.values(result.T)){for(const k of ['p','n','cl','u','l']){T[k]=new Float32Array(T[k]);trans.push(T[k].buffer);}T.idx=new Uint32Array(T.idx);trans.push(T.idx.buffer);}postMessage(result,trans);};`;const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));for(let i=0;i<Math.min(2,Math.max(1,(navigator.hardwareConcurrency||2)-1));i++){const worker=new Worker(url),slot={worker,job:null};meshWorkers.push(slot);worker.onmessage=e=>{const j=slot.job;slot.job=null;if(!j)return;const r=j.r;r.meshPending=false;if(chunks.get(ckey(r.cx,r.cz))!==r)return;if((r.meshRevision||0)!==j.revision){dirtyMeshes.add(r);return;}installMesh(r,e.data);};worker.onerror=()=>{meshPoolFailed=true;resetMeshPool();};}URL.revokeObjectURL(url);}catch{meshPoolFailed=true;resetMeshPool();}}
function buildMeshes(r){if(r.meshPending)return true;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(insideChunk(r.cx+dx,r.cz+dz))ensureData(r.cx+dx,r.cz+dz);const nearby=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)nearby[(dx+1)*3+dz+1]=chunks.get(ckey(r.cx+dx,r.cz+dz))?.data;setupMeshPool();if(meshWorkers.length){const slot=meshWorkers.find(w=>!w.job);if(!slot)return false;r.meshPending=true;slot.job={r,revision:r.meshRevision||0};try{slot.worker.postMessage({r:{data:r.data,cx:r.cx,cz:r.cz,maxY:r.maxY},nearby,ao:CFG.ao,registry:Object.fromEntries(Object.entries(REG).map(([k,v])=>[k,{solid:v.solid,transparent:v.transparent,shape:v.shape,light:v.light,kind:v.kind,fluid:v.fluid,fluidLevel:v.fluidLevel,tiles:v.tiles,faces:v.faces}])),uv:UVT});return true;}catch{meshPoolFailed=true;resetMeshPool();}}installMesh(r,calcMesh(r,nearby,CFG.ao));return true;}
function dropChunk(r){dropMeshes(r);chunks.delete(ckey(r.cx,r.cz));for(const [i,id] of buckets.get(ckey(r.cx,r.cz))||[]){if(cropByID.has(id))activeCrops.delete([r.cx*16+Math.floor(i/DEPTH/16),i%DEPTH+MIN_Y,r.cz*16+Math.floor(i/DEPTH)%16].join(','));}}
let terrainWorker=null,workerPending=new Set(),workerEpoch=0;
function stopTerrainWorker(){if(terrainWorker)terrainWorker.terminate();terrainWorker=null;workerPending.clear();workerEpoch++;dirtyMeshes.clear();}
function startTerrainWorker(){stopTerrainWorker();try{const source=`const CH=${CH},WH=${WH},MIN_Y=${MIN_Y},DEPTH=${DEPTH},WATER_Y=${WATER_Y};const MC_IDS=${JSON.stringify(MC_IDS)},seedLo=${seedLo},seedHi=${seedHi},SEEDF=${SEEDF},seedEngine=${seedEngine},legacyTerrain=${legacyTerrain},terrainProfile=${terrainProfile},jpTerrain=${jpTerrain};const buckets=new Map(),ckey=(x,z)=>x+','+z;const clamp=${clamp.toString()},lerp=${lerp.toString()},smoothstep=${smoothstep.toString()};\n${[avalanche32,lattice64,h2,h3,n2,n3,fbm2,columnInfo,genChunk].map(f=>f.toString()).join('\n')}\nonmessage=e=>{let {cx,cz}=e.data;let g=genChunk(cx,cz);postMessage({cx,cz,data:g.data,maxY:g.maxY},[g.data.buffer]);};`;const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));let w=new Worker(url);URL.revokeObjectURL(url);terrainWorker=w;const epoch=workerEpoch;w.onmessage=e=>{if(epoch!==workerEpoch)return;const {cx,cz,data,maxY}=e.data,k=ckey(cx,cz);workerPending.delete(k);if(chunks.has(k))return;let r={cx,cz,data,maxY,meshes:[],emitters:[],built:false};for(const [i,id] of buckets.get(k)||[]){r.data[i]=id;if(id)r.maxY=Math.max(r.maxY,i%DEPTH+MIN_Y);}chunks.set(k,r);wakeFluidChunk(r);};w.onerror=()=>{if(epoch===workerEpoch){const edits=[...dirtyMeshes];stopTerrainWorker();for(const r of edits)dirtyMeshes.add(r);}};}catch(e){stopTerrainWorker();}}
function requestNeighbours(cx,cz){if(!terrainWorker)return true;let ready=true;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){let x=cx+dx,z=cz+dz,k=ckey(x,z);if(!insideChunk(x,z)||chunks.has(k))continue;ready=false;if(!workerPending.has(k)&&workerPending.size<48){workerPending.add(k);terrainWorker.postMessage({cx:x,cz:z});}}return ready;}

let lastCCX=1e9,lastCCZ=1e9,buildQueue=[];
function streamChunks(pcx,pcz,budget){
 processDirty();
 const rd=CFG.rd;
 if(pcx!==lastCCX||pcz!==lastCCZ){
  if(terrainWorker&&lastCCX!==1e9&&Math.max(Math.abs(pcx-lastCCX),Math.abs(pcz-lastCCZ))>CFG.rd+2){const dirty=[...dirtyMeshes];startTerrainWorker();for(const r of dirty)dirtyMeshes.add(r);}
  lastCCX=pcx;lastCCZ=pcz;buildQueue=[];
  for(let dx=-rd;dx<=rd;dx++)for(let dz=-rd;dz<=rd;dz++){
   if(dx*dx+dz*dz>rd*rd+2||!insideChunk(pcx+dx,pcz+dz))continue;
   const r=chunks.get(ckey(pcx+dx,pcz+dz));
   if(!r||!r.built)buildQueue.push({cx:pcx+dx,cz:pcz+dz,d:dx*dx+dz*dz});
  }
  buildQueue.sort((a,b)=>a.d-b.d);
  let removed=0;
  for(const r of chunks.values()){
   const dx=r.cx-pcx,dz=r.cz-pcz;
   if(dx*dx+dz*dz>(rd+2)*(rd+2)){dropChunk(r);removed++;}
  }
 }
 const deadline=performance.now()+12;for(let i=0;i<budget&&buildQueue.length&&(i===0||performance.now()<deadline);i++){
  const next=buildQueue[0];for(const pre of buildQueue.slice(0,5))requestNeighbours(pre.cx,pre.cz);if(!requestNeighbours(next.cx,next.cz))break;const q=buildQueue[0];
  const r=chunks.get(ckey(q.cx,q.cz));
  if(r&&(r.built||r.meshPending)){buildQueue.shift();continue;}
  if(!buildMeshes(ensureData(q.cx,q.cz)))break;buildQueue.shift();
 }
}
function raycastVoxel(o,d,max,includeFluid=false){
 let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
 const sx=d.x>0?1:-1,sy=d.y>0?1:-1,sz=d.z>0?1:-1;
 const ax=Math.abs(d.x),ay=Math.abs(d.y),az=Math.abs(d.z);
 const tdx=ax>1e-9?1/ax:Infinity,tdy=ay>1e-9?1/ay:Infinity,tdz=az>1e-9?1/az:Infinity;
 let tx=ax>1e-9?(sx>0?(x+1-o.x):(o.x-x))*tdx:Infinity;
 let ty=ay>1e-9?(sy>0?(y+1-o.y):(o.y-y))*tdy:Infinity;
 let tz=az>1e-9?(sz>0?(z+1-o.z):(o.z-z))*tdz:Infinity;
 let nx=0,ny=0,nz=0,t=0;
 for(let i=0;i<200;i++){
  const id=peekBlock(x,y,z);
  if(id!==0&&(includeFluid||!fluidKind(id))){const boxes=mcBoxes(REG[id]?.shape);if(!boxes)return {x,y,z,id,nx,ny,nz,t};let best=null;for(const b of boxes){let lo=-Infinity,hi=Infinity,normal=[0,0,0];for(let k=0;k<3;k++){const a=[o.x,o.y,o.z][k],v=[d.x,d.y,d.z][k],base=[x,y,z][k],mn=base+b[k],mx=base+b[k+3];if(Math.abs(v)<1e-9){if(a<mn||a>mx){lo=Infinity;break;}continue;}const t1=(mn-a)/v,t2=(mx-a)/v,entry=Math.min(t1,t2),exit=Math.max(t1,t2);if(entry>lo){lo=entry;normal=[0,0,0];normal[k]=v>0?-1:1;}hi=Math.min(hi,exit);}if(hi>=Math.max(lo,0)&&lo<=max&&(!best||Math.max(0,lo)<best.t)){best={x,y,z,id,nx:normal[0],ny:normal[1],nz:normal[2],t:Math.max(0,lo)};}}if(best)return best;}
  if(tx<ty&&tx<tz){if(tx>max)return null;x+=sx;t=tx;tx+=tdx;nx=-sx;ny=0;nz=0;}
  else if(ty<tz){if(ty>max)return null;y+=sy;t=ty;ty+=tdy;ny=-sy;nx=0;nz=0;}
  else{if(tz>max)return null;z+=sz;t=tz;tz+=tdz;nz=-sz;nx=0;ny=0;}
 }
 return null;
}

/* ============================== PARTICLES / ORBS / CRITTERS ============================== */
const parts=[];
function spawnBurst(x,y,z,rgb,count,spread,up){
 if(!CFG.part)return;
 const max=MOBILE?240:400;
 for(let i=0;i<count&&parts.length<max;i++){
  parts.push({x:x+(rnd()-.5)*spread,y:y+(rnd()-.5)*spread,z:z+(rnd()-.5)*spread,
   vx:(rnd()-.5)*3.4,vy:rnd()*3.6+(up||1.5),vz:(rnd()-.5)*3.4,
   life:.4+rnd()*.5,r:rgb[0],g:rgb[1],b:rgb[2]});
 }
}
function updateParticles(dt){
 let n=0;
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];
  p.life-=dt;if(p.life<=0){parts.splice(i,1);continue;}
  p.vy-=16*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
 }
 for(const p of parts){partPos[n*3]=p.x;partPos[n*3+1]=p.y;partPos[n*3+2]=p.z;
  partCol[n*3]=p.r;partCol[n*3+1]=p.g;partCol[n*3+2]=p.b;n++;}
 partGeo.setDrawRange(0,n);
 partGeo.attributes.position.needsUpdate=true;partGeo.attributes.color.needsUpdate=true;
}
const orbs=[],orbGeo={g:null},orbMat={m:null};
function spawnOrb(x,y,z,v){
 if(orbs.length>50)return;
 if(!orbGeo.g){orbGeo.g=new THREE.BoxGeometry(.14,.14,.14);orbMat.m=new THREE.MeshBasicMaterial({color:0xb8f74e});}
 const m=new THREE.Mesh(orbGeo.g,orbMat.m);m.position.set(x,y,z);scene.add(m);
 orbs.push({m,x,y,z,vx:(rnd()-.5)*2,vy:2.5+rnd()*1.5,vz:(rnd()-.5)*2,v,t:0});
}
function updateOrbs(dt){
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];o.t+=dt;
  const dx=P.pos.x-o.x,dy=P.pos.y+1-o.y,dz=P.pos.z-o.z,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(ST==='playing'&&!isSpectator()&&dist>.001&&dist<2.8){o.vx+=dx/dist*26*dt;o.vy+=dy/dist*26*dt;o.vz+=dz/dist*26*dt;}
  else{o.vy-=10*dt;}
  o.vx*=.98;o.vz*=.98;
  o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
  if(isSolid(getBlock(Math.floor(o.x),Math.floor(o.y),Math.floor(o.z)))){o.y=Math.floor(o.y)+1.08;o.vy=Math.abs(o.vy)*.3;}
  o.m.position.set(o.x,o.y+Math.sin(o.t*5)*.06,o.z);
  o.m.rotation.y=o.t*3;o.m.rotation.x=o.t*2;
  if(ST==='playing'&&!isSpectator()&&dist<.75){addXP(o.v);S.xp();scene.remove(o.m);orbs.splice(i,1);continue;}
  if(o.t>60){scene.remove(o.m);orbs.splice(i,1);}
 }
}
const critters=[],critMats={},critGeos={};
function cMat(key,col){if(!critMats[key])critMats[key]=new THREE.MeshLambertMaterial({color:col});return critMats[key];}
function cGeo(key,w,h,d,ty){if(!critGeos[key]){const g=new THREE.BoxGeometry(w,h,d);if(ty)g.translate(0,ty,0);critGeos[key]=g;}return critGeos[key];}
function groundY(x,z,fromY){
 const fx=Math.floor(x),fz=Math.floor(z);
 for(let y=Math.floor(fromY)+1;y>=Math.floor(fromY)-4;y--){
  if(y<MIN_Y)return null;
  if(isSolid(getBlock(fx,y,fz)))return y+1;
 }
 return null;
}
function spawnCritter(x,z){
 const gy=groundY(x,z,columnInfo(Math.floor(x),Math.floor(z)).h+2);if(gy===null)return;
 const type=rnd()<.55?'pig':'sheep';
 const g=new THREE.Group();
 const parts2=[];
 function box(key,w,h,d,col,px2,py,pz,ty){const m=new THREE.Mesh(cGeo(key,w,h,d,ty),cMat(key,col));m.position.set(px2,py,pz);g.add(m);return m;}
 let head,legs=[];
 if(type==='pig'){
  box('pb',.8,.5,.55,0xf0a0a4,0,.62,0);
  head=box('ph',.4,.4,.4,0xf4b0b4,.5,.78,0);
  box('ps',.18,.14,.2,0xd88090,.72,.72,0);
  box('pe',.05,.06,.06,0x1a1a1a,.68,.86,.13);box('pe',.05,.06,.06,0x1a1a1a,.68,.86,-.13);
  for(let i=0;i<4;i++)legs.push(box('pl',.16,.42,.16,0xe09098,(i<2?.24:-.24),.42,(i%2?.17:-.17),-.19));
 }else{
  box('sb',.95,.65,.7,0xebebeb,0,.78,0);
  head=box('sh',.34,.36,.34,0xb8aca0,.6,.92,0);
  box('se',.05,.06,.06,0x1a1a1a,.75,1,.11);box('se',.05,.06,.06,0x1a1a1a,.75,1,-.11);
  for(let i=0;i<4;i++)legs.push(box('sl',.15,.46,.15,0x8a8078,(i<2?.28:-.28),.46,(i%2?.2:-.2),-.21));
 }
 const blob=new THREE.Mesh(cGeo('blob',1,1,1),cMat('blob',0x000000));
 blob.material=cMat('blobm',0x000000);
 if(!cMat('blobm').transparent){cMat('blobm').transparent=true;cMat('blobm').opacity=.22;}
 blob.scale.set(.7,.02,.6);
 if(!critGeos.blobCircle)critGeos.blobCircle=new THREE.CircleGeometry(.5,10);const bg=new THREE.Mesh(critGeos.blobCircle,cMat('blobm'));
 bg.rotation.x=-Math.PI/2;scene.add(bg);
 g.position.set(x,gy,z);scene.add(g);
 critters.push({g,blob:bg,type,x,z,y:gy,vy:0,yaw:rnd()*Math.PI*2,state:'idle',t:1+rnd()*2,hp:3,phase:0,head,legs,hitT:0});
}
function updateCritters(dt){
 for(let i=critters.length-1;i>=0;i--){const c=critters[i];
  const dx=c.x-P.pos.x,dz=c.z-P.pos.z;
  if(dx*dx+dz*dz>70*70){scene.remove(c.g);scene.remove(c.blob);critters.splice(i,1);continue;}
  c.t-=dt;c.hitT=Math.max(0,c.hitT-dt);
  if(c.t<=0){const r=rnd();
   if(r<.4){c.state='idle';c.t=1.5+rnd()*2.5;}
   else if(r<.65){c.state='graze';c.t=2+rnd()*2;}
   else{c.state='walk';c.t=1.5+rnd()*2.5;c.yaw=rnd()*Math.PI*2;}
   if(rnd()<.12&&dx*dx+dz*dz<400)S.oink();
  }
  let sp=0;
  if(c.state==='walk'){sp=1.15;
   const nx=c.x+Math.cos(c.yaw)*sp*dt,nz=c.z-Math.sin(c.yaw)*sp*dt;
   const gy=groundY(nx,nz,c.y);
   const aheadWater=getBlock(Math.floor(nx),Math.floor(c.y),Math.floor(nz))===19;
   if(gy===null||gy<c.y-1.6||gy>c.y+1.1||aheadWater){c.yaw+=Math.PI*(.5+rnd()*.5);}
   else{c.x=nx;c.z=nz;}
  }
  const gy=groundY(c.x,c.z,c.y);
  if(gy!==null&&c.y<=gy+.02&&c.vy<=0){c.y=gy;c.vy=0;}
  else{c.vy-=20*dt;c.y+=c.vy*dt;if(gy!==null&&c.y<gy){c.y=gy;c.vy=0;}}
  c.phase+=sp*dt*7;
  c.g.position.set(c.x,c.y,c.z);
  c.g.rotation.y=c.yaw;
  const punch=c.hitT>0?1+c.hitT*.5:1;
  c.g.scale.set(punch,punch,punch);
  for(let l=0;l<4;l++)c.legs[l].rotation.x=sp>0?Math.sin(c.phase+(l%2)*Math.PI+(l>1?Math.PI:0))*.55:0;
  c.head.rotation.z=c.state==='graze'?-.55:Math.sin(c.phase*.4)*.06;
  c.blob.position.set(c.x,(gy!==null?gy:c.y)+.02,c.z);
 }
}
let mcSummons=[],mcSpawnClock=0,mcFrame=0,iceProjectiles=[],savedAnimals=[];
const animalFoods={cow:['wheat'],mooshroom:['wheat'],sheep:['wheat'],goat:['wheat'],pig:['carrot','potato','beetroot'],chicken:['wheat_seeds','melon_seeds','pumpkin_seeds','beetroot_seeds','torchflower_seeds'],wolf:['beef','cooked_beef','porkchop','cooked_porkchop','chicken','cooked_chicken','mutton','cooked_mutton','rabbit','cooked_rabbit','rotten_flesh'],cat:['cod','salmon'],horse:['golden_apple','golden_carrot'],donkey:['golden_apple','golden_carrot'],rabbit:['carrot','golden_carrot','dandelion'],fox:['sweet_berries','glow_berries'],llama:['hay_block'],bee:['dandelion','poppy','blue_orchid','allium','azure_bluet','oxeye_daisy','cornflower','lily_of_the_valley','sunflower']};
function animalRecord(m){return {name:m.name,x:m.x,y:m.y,z:m.z,hp:m.hp,tamed:!!m.tamed,sitting:!!m.sitting,baby:Math.max(0,m.baby||0),forever:!!m.forever,sheared:!!m.sheared,cool:Math.max(0,m.breedCool||0)};}
function validateAnimals(a){return (Array.isArray(a)?a:[]).slice(0,128).filter(m=>m&&Object.prototype.hasOwnProperty.call(animalFoods,m.name)&&[m.x,m.y,m.z,m.hp].every(Number.isFinite)&&insideWorld(m.x,m.z)&&m.y>=MIN_Y&&m.y<WH&&m.hp>0).map(m=>({name:m.name,x:m.x,y:m.y,z:m.z,hp:Math.min(40,m.hp),tamed:m.tamed===true&&['wolf','cat'].includes(m.name),sitting:m.sitting===true,baby:Math.max(0,Math.min(1200,Number(m.baby)||0)),forever:m.forever===true,sheared:m.sheared===true,cool:Math.max(0,Math.min(300,Number(m.cool)||0))}));}
function sizeAnimal(m){const scale=(m.baby>0||m.forever)?0.55:1;if(m.sizeFactor!==scale){const old=m.sizeFactor||1;m.height*=scale/old;m.width*=scale/old;m.hitY*=scale/old;m.g.scale.setScalar(scale);m.sizeFactor=scale;}}
function restoreAnimals(){for(let i=savedAnimals.length-1;i>=0;i--){const a=savedAnimals[i];if(Math.hypot(a.x-P.pos.x,a.z-P.pos.z)>48||!chunks.has(ckey(Math.floor(a.x)>>4,Math.floor(a.z)>>4)))continue;if(mcSpawn(a.name,a.x,a.z,a.y)){const m=mcSummons.at(-1);Object.assign(m,{hp:Math.min(a.hp,a.tamed&&a.name==='wolf'?40:m.health),tamed:a.tamed,sitting:a.sitting,baby:a.baby,forever:a.forever,sheared:a.sheared,breedCool:a.cool,persistent:true});sizeAnimal(m);savedAnimals.splice(i,1);}}}
function animalInteract(o,d,id){if(P.sneak)return false;let best=null,dist=3;for(const m of mcSummons){if(!animalFoods[m.name])continue;const t=mcRayMob(o,d,m,dist);if(t!==null&&t<dist){best=m;dist=t;}}if(!best||raycastVoxel(o,d,dist))return false;const m=best,n=REG[id]?.mc||'',creative=CFG.mode==='creative';if(!creative&&!inv[id]&&id!==0)return false;const consume=()=>creative||takeItems([[id,1]]);if(m.tamed&&!id){m.sitting=!m.sitting;showHint(m.sitting?'Pet is sitting':'Pet is following',2);return true;}if((m.name==='wolf'&&n==='bone'||m.name==='cat'&&['cod','salmon'].includes(n))&&!m.tamed){if(consume()){if(rnd()<1/3){m.tamed=m.persistent=true;m.hp=m.name==='wolf'?40:10;showHint('Tamed '+mcPretty(m.name),3);}else showHint('Try feeding again',2);}return true;}if(n==='golden_dandelion'&&m.baby>0){if(consume()){m.forever=!m.forever;m.persistent=true;showHint(m.forever?'Baby stays small':'Baby can grow',2);}return true;}if(!animalFoods[m.name].includes(n))return false;if(m.name==='wolf'||m.name==='cat'){if(!m.tamed)return false;if(m.hp<(m.name==='wolf'?40:10)){if(consume())m.hp=Math.min(m.name==='wolf'?40:10,m.hp+4);return true;}}if(m.baby>0||m.forever){if(consume()){m.baby=Math.max(0,m.baby-120);sizeAnimal(m);}return true;}if(m.breedCool>0){showHint('Animal needs time before breeding',2);return true;}if(consume()){m.love=30;m.persistent=true;showHint('Feed another nearby '+mcPretty(m.name)+' to breed',3);}return true;}
function animalTick(m,dt){if(!animalFoods[m.name])return;m.breedCool=Math.max(0,(m.breedCool||0)-dt);m.love=Math.max(0,(m.love||0)-dt);if(m.baby>0&&!m.forever){m.baby=Math.max(0,m.baby-dt);sizeAnimal(m);}if(m.love>0&&mcSummons.length<CFG.mobCap){const mate=mcSummons.find(a=>a!==m&&a.name===m.name&&a.love>0&&Math.hypot(a.x-m.x,a.z-m.z)<3&&Math.abs(a.y-m.y)<2);if(mate&&mcSpawn(m.name,(m.x+mate.x)/2,(m.z+mate.z)/2)){const baby=mcSummons.at(-1);baby.baby=1200;baby.persistent=true;baby.tamed=!!(m.tamed&&mate.tamed);if(baby.tamed&&baby.name==='wolf')baby.hp=40;sizeAnimal(baby);m.love=mate.love=0;m.breedCool=mate.breedCool=300;m.persistent=mate.persistent=true;addXP(3);showHint('A baby '+mcPretty(m.name)+' was born!',3);}}}

function iceShot(m,ice=true){const o=V3(m.x,m.y+1.4,m.z),delta=V3(P.pos.x,P.pos.y+1,P.pos.z).sub(o),dist=delta.length();if(dist<.1||raycastVoxel(o,delta.clone().normalize(),dist))return false;const mesh=ice?horizonBox(.19,.19,.19,0xb7e6ff):horizonBox(.055,.055,.58,0x977552);if(!ice)mesh.quaternion.setFromUnitVectors(V3(0,0,1),delta.clone().normalize());mesh.position.copy(o);scene.add(mesh);iceProjectiles.push({mesh,pos:o,vel:delta.normalize().multiplyScalar(12),life:2.5,ice});return true;}
function iceTick(dt){for(let i=iceProjectiles.length-1;i>=0;i--){const a=iceProjectiles[i],v=a.vel.clone();a.life-=dt;a.vel.y-=4*dt;const len=v.length()*dt,dir=v.clone().normalize();let hit=a.life<=0||!!raycastVoxel(a.pos,dir,len);a.pos.addScaledVector(v,dt);if(!hit&&!invulnerable()&&Math.hypot(a.pos.x-P.pos.x,a.pos.y-P.pos.y-1,a.pos.z-P.pos.z)<.72){damage(a.ice?2:CFG.difficulty==='hard'?3:CFG.difficulty==='easy'?1:2);if(a.ice){cmdEffects.freezing={left:5,amp:0};P.vel.addScaledVector(dir,2.5);}hit=true;}if(hit){scene.remove(a.mesh);iceProjectiles.splice(i,1);}else a.mesh.position.copy(a.pos);}}

const mcHostile=/frostbite|zombie|skeleton|creeper|spider|warden|wither|dragon|blaze|ghast|hoglin|zoglin|pillager|vindicator|evoker|illusioner|witch|phantom|slime|magma_cube|breeze|bogged|drowned|husk|stray|parched|ravager|silverfish|endermite|shulker|guardian|creaking|piglin_brute|vex|giant/;
const mcQuad=/pig$|cow|sheep|horse|donkey|mule|wolf|cat$|ocelot|llama|camel|goat|panda|bear|fox|rabbit|hoglin|zoglin|ravager|sniffer|armadillo|mooshroom|turtle|strider/;
const mcFly=/bat$|bee$|allay|parrot|phantom|ghast|dragon|vex|blaze|breeze/;
const mcObject=/ice_ball|boat|raft|minecart|display|frame|stand|painting|marker|interaction|player|mannequin|arrow|charge|fireball|potion|egg$|snowball|trident|pearl|eye_of_ender|experience|item$|tnt|crystal|fishing_bobber|fangs|lightning|falling_block|leash_knot|rocket|bullet|spit|area_effect_cloud|ominous_item_spawner/;
// Original pixel-art creature models. Shared geometry/material caches, articulated joints.
const mobSkins=new Map(),mobBoxes=new Map();
function mobSkin(color,face='',pattern=''){
 const key=[color,face,pattern].join(':');if(mobSkins.has(key))return mobSkins.get(key);
 const cv=cnv(16,16),ctx=cv.getContext('2d'),r=color>>16&255,g=color>>8&255,b=color&255;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){let v=((x*37+y*61+x*y*17+color)%23)-11; if(pattern==='cow'&&((x>8&&y<7)||(x<5&&y>9)||(x>12&&y>12)))v=-65; if(pattern==='sheep')v+=((x>>1)+(y>>1))%2*10; if(pattern==='stripe'&&(y%5<2))v=-45;ctx.fillStyle=`rgb(${clamp(r+v,0,255)},${clamp(g+v,0,255)},${clamp(b+v,0,255)})`;ctx.fillRect(x,y,1,1);}
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 if(face==='creeper'){rect(2,4,4,4,'#14211a');rect(10,4,4,4,'#14211a');rect(6,8,4,6,'#14211a');rect(4,10,2,6,'#14211a');rect(10,10,2,6,'#14211a');}
 else if(face==='skeleton'){rect(2,5,4,3,'#373735');rect(10,5,4,3,'#373735');rect(6,9,4,2,'#69655e');rect(3,12,10,1,'#4d4c47');for(let x=4;x<13;x+=3)rect(x,12,1,2,'#4d4c47');}
 else if(face==='enderman'){rect(1,7,6,2,'#b453ee');rect(9,7,6,2,'#b453ee');rect(3,7,2,2,'#ffe0ff');rect(11,7,2,2,'#ffe0ff');}
 else if(face==='spider'){for(const [x,y,w] of [[1,5,3],[5,4,3],[9,4,3],[13,5,2],[4,9,3],[9,9,3]])rect(x,y,w,2,'#bd2725');}
 else if(face==='ghast'){rect(3,5,2,3,'#393536');rect(11,5,2,3,'#393536');rect(6,11,4,3,'#666066');}
 else if(face){let eyes=face==='zombie'||face==='frostbite'?'#243522':'#201d1b';rect(2,5,4,2,eyes);rect(10,5,4,2,eyes);if(!['zombie','frostbite'].includes(face)){rect(2,5,1,1,'#faf5e8');rect(10,5,1,1,'#faf5e8');}if(face==='villager'){rect(5,3,6,1,'#4c3729');rect(5,5,1,2,'#639a4b');rect(10,5,1,2,'#639a4b');}else if(face==='zombie'||face==='frostbite')rect(6,10,4,2,'#3e5039');else rect(6,12,4,1,'#6b5145');}
 const tex=new THREE.CanvasTexture(cv);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;const mat=new THREE.MeshLambertMaterial({map:tex});mobSkins.set(key,mat);return mat;
}
function mobModel(name){
 const g=new THREE.Group(),legs=[],arms=[],wings=[];let head=null,hitY=.85,height=1.7,width=.65,health=10,kind='biped',fly=false;
 const box=(w,h,d,c,x,y,z,parent=g,face='',pattern='')=>{const key=[w,h,d].join(':');if(!mobBoxes.has(key))mobBoxes.set(key,new THREE.BoxGeometry(w,h,d));const mat=mobSkin(c,'',pattern),m=new THREE.Mesh(mobBoxes.get(key),face?[mat,mat,mat,mat,mat,mobSkin(c,face,pattern)]:mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
 const joint=(w,h,d,c,x,y,z,list,pattern='')=>{const p=new THREE.Group();p.position.set(x,y,z);g.add(p);box(w,h,d,c,0,-h/2,0,p,'',pattern);list.push(p);return p;};
 const skull=(w,h,d,c,x,y,z,face,pattern='')=>{head=new THREE.Group();head.position.set(x,y,z);g.add(head);box(w,h,d,c,0,0,0,head,face,pattern);return head;};
 if(name==='creeper'){kind='creeper';health=20;hitY=.85;height=1.7;width=.65;box(.42,.78,.27,0x60a443,0,.80,0);skull(.51,.51,.51,0x67af48,0,1.42,0,'creeper');for(const z of [-.19,.19])for(const x of [-.16,.16])joint(.22,.39,.23,0x60a443,x,.42,z,legs);}
 else if(/spider|silverfish|endermite/.test(name)){kind='spider';const small=/cave_spider|silverfish|endermite/.test(name),s=small?.65:1;health=name==='spider'?16:12;hitY=.34*s;height=.85*s;width=1.35*s;const c=small?0x355c59:0x3d302c;box(.74*s,.52*s,.73*s,c,0,.39*s,.15*s);box(.53*s,.39*s,.45*s,c,0,.36*s,-.19*s);skull(.48*s,.35*s,.42*s,c,0,.37*s,-.54*s,'spider');for(const side of [-1,1])for(let j=0;j<4;j++){let p=new THREE.Group();p.position.set(side*.22*s,.3*s,(j-1.5)*.19*s);g.add(p);p.rotation.y=side*(j-1.5)*.29;box(.54*s,.105*s,.105*s,c,side*.25*s,0,0,p);box(.15*s,.26*s,.13*s,c,side*.49*s,-.1*s,0,p);legs.push(p);}}
 else if(/slime|magma_cube|sulfur_cube/.test(name)){kind='slime';height=.85;width=.85;hitY=.42;health=16;const c=name==='slime'?0x78ba49:name==='magma_cube'?0x643121:0xdbc45a;skull(.84,.84,.84,c,0,.42,0,'animal');}
 else if(/ghast|shulker/.test(name)){kind='floating';fly=/ghast/.test(name);width=fly?1.6:.8;height=fly?2.1:.8;hitY=fly?1.25:.4;health=fly?10:30;skull(width,width,width,fly?0xe6e1dc:0x9e79ae,0,fly?1.3:.42,0,'ghast');if(fly)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)joint(.13,.55+((x*x+z*z)%2)*.12,.13,0xd6d0d0,x*.43,.55,z*.43,legs);}
 else if(/chicken|parrot|bee|bat|allay|vex|phantom/.test(name)){kind='winged';fly=name!=='chicken';height=name==='chicken'?.7:.8;width=.5;hitY=.4;health=name==='chicken'?4:10;let c=name==='chicken'?0xece8dd:name==='bee'?0xe9bd3e:name==='parrot'?0x3d9f69:name==='bat'?0x49372f:0x5fa5cc;box(.4,.34,.47,c,0,.33,0,g,'',name==='bee'?'stripe':'');skull(.27,.28,.26,c,0,.57,-.19,'animal');if(/chicken|parrot/.test(name)){box(.18,.09,.16,0xe5b63a,0,-.03,-.19,head);if(name==='chicken')box(.10,.12,.06,0xbb3333,0,-.13,-.13,head);}for(const s of [-1,1]){const p=new THREE.Group();p.position.set(s*.20,.41,0);g.add(p);box(.28,.06,.32,fly?0xb8d0dd:c,s*.14,0,0,p);wings.push(p);if(!fly)joint(.055,.20,.07,0xc49b39,s*.1,.2,0,legs);}}
 else if(/^(cod|salmon|tropical_fish|pufferfish|dolphin|squid|glow_squid|axolotl|nautilus|zombie_nautilus|guardian|elder_guardian)$/.test(name)){kind='aquatic';height=.6;width=.6;hitY=.3;health=/guardian/.test(name)?30:8;let c=name==='salmon'?0xba6557:name==='tropical_fish'?0xe6a849:name==='pufferfish'?0xd4bc62:name.includes('squid')?0x315970:name==='axolotl'?0xe7a3c4:0x8d9d98;if(name.includes('squid')){skull(.45,.55,.45,c,0,.50,0,'animal');for(let i=0;i<8;i++){const a=i*Math.PI/4;joint(.09,.45,.09,c,Math.sin(a)*.16,.30,Math.cos(a)*.16,legs);}}else{box(.30,.32,.66,c,0,.32,0);skull(.31,.29,.25,c,0,.32,-.34,'animal');box(.06,.36,.25,c,0,.32,.45);box(.07,.16,.23,c,0,.56,.02);}}
 else if(/golem|blaze|wither$/.test(name)){kind='construct';let c=name==='blaze'?0xe4b43e:name==='copper_golem'?0xc68451:name==='wither'?0x39363d:0xd3cbbb;height=name==='iron_golem'?2.7:1.6;hitY=height*.6;width=name==='iron_golem'?1.35:.8;health=name==='iron_golem'?100:name==='wither'?300:name==='copper_golem'?12:20;fly=/blaze|wither/.test(name);if(name==='blaze'){skull(.48,.48,.48,c,0,1.25,0,'animal');for(let i=0;i<12;i++){let a=i*Math.PI*2/6;box(.10,.48,.10,c,Math.cos(a)*.46,i<6?.42:.86,Math.sin(a)*.46);}}else{box(width*.75,height*.35,.38,c,0,height*.60,0);skull(.45,.48,.42,c,0,height-.24,0,'villager');for(const side of [-1,1]){joint(.22,height*.44,.27,c,side*width*.49,height*.76,0,arms);joint(.26,height*.40,.28,c,side*width*.21,height*.4,0,legs);if(name==='wither')box(.38,.38,.38,c,side*.50,height-.3,0,g,'skeleton');}}}
 else if(mcQuad.test(name)){kind='quad';let c=0xa79177,skin=0xa79177,pattern='',L=.82,W=.54,H=.55,leg=.40,hw=.35,hh=.35,hd=.35;health=10;if(/cow|mooshroom/.test(name)){c=name==='mooshroom'?0xa33831:0x99714c;skin=c;pattern='cow';L=.90;H=.61;leg=.53;hw=.42;hh=.43;hd=.39;}else if(name==='pig'){c=0xe49ca1;skin=0xeeb1b5;leg=.37;hw=.49;hh=.40;hd=.43;}else if(name==='sheep'){c=0xe4dfd5;skin=0xb8a28b;pattern='sheep';L=.9;W=.66;H=.64;leg=.47;health=8;}else if(/horse|donkey|mule|camel|llama/.test(name)){c=0x977050;skin=c;leg=.8;L=1.05;H=.63;hw=.35;hh=.58;hd=.42;health=24;}else if(/wolf|cat|ocelot|fox/.test(name)){c=name==='fox'?0xd17831:name==='wolf'?0xb2b4af:0xb98a51;skin=c;L=.66;W=.34;H=.39;leg=.32;hw=.34;hh=.35;hd=.34;health=10;}else if(name==='rabbit'){c=0xb7a18c;skin=c;L=.38;W=.30;H=.34;leg=.20;hw=.28;hh=.28;hd=.26;health=3;}else if(/bear|panda|ravager|hoglin|zoglin/.test(name)){c=name==='polar_bear'?0xe7e4db:name==='panda'?0xe4e0d7:0x76675a;skin=c;L=1.2;W=.78;H=.78;leg=.52;health=30;}width=Math.max(W,.48);height=leg+H+hh*.75;hitY=leg+H*.6;box(W,H,L,c,0,leg+H/2,0,g,'',pattern);skull(hw,hh,hd,skin,0,leg+H*.85,-L*.52,'animal');if(name==='pig'){box(.29,.17,.15,0xd68991,0,-.06,-hd/2-.065,head);for(const s of [-1,1])box(.036,.045,.009,0x8f4d55,s*.067,-.06,-hd/2-.143,head);}if(/cow|mooshroom|sheep|horse|wolf|fox|cat|rabbit|goat|llama|donkey/.test(name)){for(const s of [-1,1]){box(.10,name==='rabbit'?.29:.15,.12,skin,s*hw*.35,hh*.52,0,head);if(/cow|mooshroom|goat/.test(name))box(.075,.14,.09,0xd9d1b2,s*hw*.43,hh*.65,.02,head);}}if(/cow|mooshroom|wolf|fox|horse|donkey/.test(name))box(hw*.7,.13,.14,/cow|mooshroom/.test(name)?0xbc9b88:0xd0b6a1,0,-hh*.23,-hd*.60,head);for(const z of [-L*.31,L*.31])for(const x of [-W*.32,W*.32])joint(W*.27,leg,W*.28,name==='sheep'?0x928373:c,x,leg,z,legs);if(/wolf|fox|cat|horse|donkey/.test(name)){const tail=box(.12,.34,.13,c,0,leg+H*.65,L*.58);tail.rotation.x=-.65;}}
 else if(/ender_dragon/.test(name)){kind='dragon';fly=true;health=200;width=2.3;height=1.65;hitY=1;box(.70,.65,1.9,0x27212f,0,.8,0);skull(.65,.55,.72,0x28222d,0,1,-1.05,'enderman');box(.28,.25,1.4,0x312b35,0,.72,1.48);for(const s of [-1,1]){let p=new THREE.Group();p.position.set(s*.35,1,0);g.add(p);box(1.5,.08,1.08,0x3c3045,s*.75,0,0,p);wings.push(p);}}
 else {const skeleton=/skeleton|stray|bogged|parched/.test(name),end=name==='enderman',vill=/villager|trader|pillager|vindicator|evoker|witch/.test(name),zombie=/zombie|husk|drowned|frostbite|giant/.test(name),frost=name==='frostbite';let skin=zombie?frost?0x85c1db:name==='husk'?0xb2a17b:0x638d4d:skeleton?0xd4d2c7:end?0x26232d:vill?0xb89470:name==='warden'?0x2e6268:0xd2b280,shirt=zombie?frost?0x5686a1:0x3b9b9a:skeleton?0xc4c2b7:end?skin:vill?0x805c3d:name==='warden'?0x25464c:0x6b8196,pants=zombie?0x434b86:skeleton?skin:end?skin:vill?0x634c39:0x424a59;let scale=end?1.52:name==='giant'?2.5:name==='warden'?1.55:1;health=end?40:name==='warden'?500:20;height=1.88*scale;hitY=1.08*scale;width=.64*scale;box(.5*scale,.72*scale,.25*scale,shirt,0,1.07*scale,0);skull(.5*scale,.5*scale,.5*scale,skin,0,1.69*scale,0,skeleton?'skeleton':end?'enderman':vill?'villager':frost?'frostbite':zombie?'zombie':'animal');if(vill)box(.14*scale,.24*scale,.17*scale,skin,0,-.08*scale,-.31*scale,head);for(const s of [-1,1]){joint((skeleton?.105:.22)*scale,.70*scale,(skeleton?.11:.24)*scale,pants,s*.13*scale,.72*scale,0,legs);joint((skeleton?.10:.22)*scale,.70*scale,(skeleton?.11:.23)*scale,skin,s*.37*scale,1.43*scale,0,arms);}if(zombie)for(const a of arms)a.rotation.x=-Math.PI/2;if(skeleton){for(let y=0;y<3;y++)box(.43*scale,.04*scale,.035*scale,0xe0ded4,0,(.94+y*.14)*scale,-.14*scale);const bow=arms[0];box(.07,.48,.08,0x85532e,0,-.58,-.13,bow);box(.025,.48,.025,0xd4cec3,.10,-.58,-.13,bow);box(.12,.055,.08,0x85532e,.05,-.35,-.13,bow);box(.12,.055,.08,0x85532e,.05,-.81,-.13,bow);}}
 return {g,legs,arms,wings,head,hitY,height,width,health,kind,fly};
}
function mcSpawn(name,x,z,savedY){const object=mcObject.test(name),hostile=mcHostile.test(name)&&name!=='happy_ghast'&&!object;if(CFG.difficulty==='peaceful'&&hostile)return false;if(!MC_ENTITIES.includes(name)||mcSummons.length>=CFG.mobCap)return false;const gx=Math.floor(x),gz=Math.floor(z);if(!insideWorld(gx,gz))return false;let y=Number.isFinite(savedY)?groundY(x,z,savedY):groundY(x,z,Math.floor(P.pos.y)+1);if(y===null&&!Number.isFinite(savedY))y=groundY(x,z,columnInfo(gx,gz).h+2);if(y===null)return false;let model;if(object){const g=new THREE.Group(),color=parseInt(seedHash(name).toString(16).slice(-6),16);let hitY=.45;function box(w,h,d,c,x,y,z){const m=horizonBox(w,h,d,c);m.position.set(x,y,z);g.add(m);return m;}if(/boat|raft|minecart/.test(name)){box(1.1,.23,.75,color,0,.15,0);box(.12,.34,.75,color,-.5,.36,0);box(.12,.34,.75,color,.5,.36,0);box(1,.32,.12,color,0,.36,.31);box(1,.32,.12,color,0,.36,-.31);hitY=.35;}else if(/arrow|trident|charge/.test(name)){box(.12,.12,.85,color,0,.55,0);hitY=.55;}else{box(.42,.42,.42,color,0,.45,0);hitY=.45;}model={g,legs:[],arms:[],wings:[],head:null,hitY,height:hitY*2,width:/boat|raft|minecart/.test(name)?1.1:.5,health:6,kind:'object',fly:false};}else model=mobModel(name);const {g,fly}=model;if(model.kind==='aquatic'){let wy=Math.floor(P.pos.y);for(let yy=wy+3;yy>=wy-5;yy--)if(peekBlock(gx,yy,gz)===19){y=yy+.15;break;}}if(!object&&!fly&&!mobSpace(x,y,z,model))return false;if(fly)y=Number.isFinite(savedY)?savedY:y+1.8;g.position.set(x,y,z);scene.add(g);mcSummons.push({...model,x,z,y,name,hostile,object,hp:model.health,phase:rnd()*6,angle:rnd()*Math.PI*2,t:0,atk:0,hitT:0,heading:0});return true;}
function mobSpace(x,y,z,m){const r=Math.min(.55,m.width*.42);for(const xx of [x-r,x+r])for(const zz of [z-r,z+r])for(let yy=Math.floor(y+.02);yy<=Math.floor(y+m.height-.04);yy++){const id=peekBlock(Math.floor(xx),yy,Math.floor(zz));if(isSolid(id)||(id===19&&m.kind!=='aquatic'))return false;}return true;}
function mcClear(){savedAnimals=[];for(const m of mcSummons)scene.remove(m.g);mcSummons=[];for(const a of iceProjectiles)scene.remove(a.mesh);iceProjectiles=[];}
function spawnDark(x,y,z){const q=[[x,y,z,0]],seen=new Set([x+','+y+','+z]);for(let i=0;i<q.length;i++){const [a,b,c,d]=q[i],id=peekBlock(a,b,c);if((REG[id]?.light||0)>d)return false;if(d>=14||i&&isOpaque(id))continue;for(const [u,v,w] of [[a+1,b,c],[a-1,b,c],[a,b+1,c],[a,b-1,c],[a,b,c+1],[a,b,c-1]]){if(v<MIN_Y||v>=WH||!insideWorld(u,w)||!chunks.has(ckey(u>>4,w>>4)))continue;const k=u+','+v+','+w;if(seen.has(k))continue;seen.add(k);q.push([u,v,w,d+1]);}}return true;}
function mcTick(dt){iceTick(dt);mcSpawnClock-=dt;if(mcSpawnClock<0){mcSpawnClock=9;restoreAnimals();if(CFG.spawnMobs&&!hardcoreDead){const night=Math.sin(worldT*Math.PI*2)<-.09, pool=night&&CFG.difficulty!=='peaceful'?(columnInfo(P.pos.x,P.pos.z).b===3?['frostbite','skeleton','stray']:['zombie','skeleton','creeper','spider']):['cow','chicken','rabbit','fox','wolf','pig','sheep'];if(mcSummons.length<Math.min(8,CFG.mobCap)&&!savedAnimals.some(a=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)<48)){const a=rnd()*Math.PI*2;const radius=night?24+rnd()*8:16;const x=P.pos.x+Math.cos(a)*radius,z=P.pos.z+Math.sin(a)*radius;const inf=columnInfo(Math.floor(x),Math.floor(z));if(chunks.has(ckey(Math.floor(x)>>4,Math.floor(z)>>4))&&inf.h>WATER_Y&&(!night||CFG.difficulty==='peaceful'||spawnDark(Math.floor(x),inf.h+1,Math.floor(z))))mcSpawn(choice(pool),Math.floor(x)+.5,Math.floor(z)+.5);}}}
 for(let i=mcSummons.length-1;i>=0;i--){const m=mcSummons[i],dx=P.pos.x-m.x,dz=P.pos.z-m.z,d=Math.hypot(dx,dz);if(d>128||(m.hostile&&CFG.difficulty==='peaceful')){if(m.persistent&&m.hp>0&&savedAnimals.length<128)savedAnimals.push(animalRecord(m));scene.remove(m.g);mcSummons.splice(i,1);continue;}if(m.object)continue;animalTick(m,dt);if(CFG.classicSurvival!==false&&/^(zombie|skeleton|stray|husk)$/.test(m.name)&&Math.sin(worldT*Math.PI*2)>.2&&m.name!=='husk'&&Math.floor(m.y)>=columnInfo(Math.floor(m.x),Math.floor(m.z)).h+1){let sheltered=false;for(let yy=Math.floor(m.y)+2;yy<Math.min(WH,Math.floor(m.y)+18);yy++)if(isOpaque(peekBlock(Math.floor(m.x),yy,Math.floor(m.z)))){sheltered=true;break;}if(!sheltered){m.hp-=dt*.8;if(rnd()<dt*6)spawnBurst(m.x,m.y+m.height*.7,m.z,[1,.55,.15],2,.35,1.2);if(m.hp<=0){spawnBurst(m.x,m.y+m.hitY,m.z,[.9,.9,.9],10,.4,1.0);scene.remove(m.g);mcSummons.splice(i,1);continue;}}}if(m.hp<=0){scene.remove(m.g);mcSummons.splice(i,1);continue;}m.t-=dt;m.atk-=dt;m.hitT=Math.max(0,m.hitT-dt);let chasing=m.hostile&&CFG.difficulty!=='peaceful'&&!invulnerable()&&d<20;if(m.t<0){m.t=1+rnd()*4;m.angle=rnd()*Math.PI*2;m.idle=!chasing&&rnd()<.4;}let following=m.tamed&&!m.sitting&&d>3&&d<32;let a=chasing||following?Math.atan2(dz,dx):m.angle,sp=chasing?(m.kind==='spider'?2.4:1.8):m.idle?0:.72;if(m.tamed&&!chasing)sp=following?2.4:0;if(chasing&&(/skeleton|stray|bogged|parched|frostbite/.test(m.name)?d<7:d<1.15))sp=0;const ox=m.x,oz=m.z,x=m.x+Math.cos(a)*dt*sp,z=m.z+Math.sin(a)*dt*sp;let moved=false;if(sp>0)for(const [xx,zz] of [[x,z],[x,m.z],[m.x,z]]){if(!insideWorld(Math.floor(xx),Math.floor(zz)))continue;let yy=groundY(xx,zz,m.y-(m.fly?2:0));if(yy!==null&&yy<=m.y+1.15&&(m.fly||mobSpace(xx,yy,zz,m))){m.x=xx;m.z=zz;if(m.fly)m.y=yy+2+Math.sin(simT*2+m.phase)*.18;else if(yy>m.y)m.y=yy;moved=true;break;}}if(!m.fly){const gyNow=groundY(m.x,m.z,m.y);if(gyNow!==null&&m.y<=gyNow+.03&&(m.vy||0)<=0){if((m.vy||0)<-10)m.hp-=Math.floor(-(m.vy)-9);m.y=gyNow;m.vy=0;}else{m.vy=(m.vy||0)-20*dt;m.y+=m.vy*dt;if(gyNow!==null&&m.y<gyNow){if(m.vy<-10)m.hp-=Math.floor(-m.vy-9);m.y=gyNow;m.vy=0;}if(m.y<MIN_Y-8)m.hp=0;}}if(!moved&&sp>0){if(!chasing){m.angle+=1.5;m.t=.2;}else if(!m.fly&&(m.vy||0)===0&&groundY(m.x,m.z,m.y)!==null){m.vy=6.2;}}let walking=Math.hypot(m.x-ox,m.z-oz)>.0001;m.phase+=walking?dt*sp*5:0;const target=Math.atan2(-Math.cos(a),-Math.sin(a));m.heading+=Math.atan2(Math.sin(target-m.heading),Math.cos(target-m.heading))*Math.min(1,dt*10);m.g.position.set(m.x,m.y,m.z);m.g.rotation.y=m.heading;const swing=walking?Math.sin(m.phase)*.62:0;for(let j=0;j<m.legs.length;j++){if(m.kind==='spider')m.legs[j].rotation.z=(j<4?-1:1)*Math.sin(m.phase+j*1.7)*(walking?.24:0);else m.legs[j].rotation.x=swing*((j===0||j===3)?1:-1);}for(let j=0;j<m.arms.length;j++)m.arms[j].rotation.x=(/zombie|husk|drowned|frostbite/.test(m.name)&&chasing?-1.4:/skeleton|stray|bogged|parched/.test(m.name)&&chasing?-1.15:0)-swing*(j===0?1:-1);for(let j=0;j<m.wings.length;j++)m.wings[j].rotation.z=Math.sin(simT*13+m.phase)*(j===0?1:-1)*.65;if(m.kind==='slime'){const bounce=walking?Math.abs(Math.sin(m.phase*.65))*.18:0;m.g.position.y+=bounce;m.g.scale.y=1-bounce*.8;}if(m.name==='creeper'&&m.fuse>0){const sw=1+m.fuse*.22;m.g.scale.set(sw,1+m.fuse*.12,sw);}else if(!m.baby&&!m.forever&&m.kind!=='slime'){m.g.scale.set(1,1,1);}if((m.hitT>0||(m.name==='creeper'&&m.fuse>0))&&!m._tinted){m._tinted=true;m.g.traverse(o=>{if(o.isMesh&&o.material)o.material=Array.isArray(o.material)?o.material.map(mt=>mt.clone()):o.material.clone();});}if(m._tinted){const col=(m.name==='creeper'&&m.fuse>0&&Math.sin(m.fuse*24)>0)?0xffffff:(m.hitT>0?0x881111:0x000000);m.g.traverse(o=>{if(!o.isMesh||!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const mt of ms)if(mt.emissive)mt.emissive.setHex(col);});}if(m.head&&chasing){m.head.rotation.x=clamp(Math.atan2(m.y+m.hitY-(P.pos.y+1.4),Math.max(.1,d)),-.55,.55);}else if(m.head)m.head.rotation.x=0;if(m.name==='creeper'){if(chasing&&d<2.7&&Math.abs(P.pos.y-m.y)<2){if(!m.fuse)showHint('Creeper nearby! Move away!',2);m.fuse=(m.fuse||0)+dt;if(m.fuse>=1.5){const cx=Math.floor(m.x),cy=Math.floor(m.y),cz=Math.floor(m.z);for(let ox=-2;ox<=2;ox++)for(let oy=-1;oy<=2;oy++)for(let oz=-2;oz<=2;oz++){if(ox*ox+oy*oy+oz*oz>5)continue;const id=peekBlock(cx+ox,cy+oy,cz+oz);if(id&&id!==18&&id!==19&&!stationData[[cx+ox,cy+oy,cz+oz].join(',')])setBlock(cx+ox,cy+oy,cz+oz,0);}if(d<3.5&&CFG.difficulty!=='peaceful')damage(Math.round(8-d));spawnBurst(m.x,m.y+.9,m.z,[.95,.92,.85],34,1.6,3.2);spawnBurst(m.x,m.y+.9,m.z,[.35,.35,.35],16,1.2,2.0);S.break('stone');scene.remove(m.g);mcSummons.splice(i,1);continue;}}else m.fuse=0;}else if(chasing&&m.name==='frostbite'&&d<14&&Math.abs(P.pos.y-m.y)<4&&m.atk<=0){if(iceShot(m))m.atk=2.5;}else if(chasing&&/skeleton|stray/.test(m.name)&&d<12&&Math.abs(P.pos.y-m.y)<4&&m.atk<=0){const from=V3(m.x,m.y+1.5,m.z),delta=V3(P.pos.x,P.pos.y+1,P.pos.z).sub(from),range=delta.length();if(!raycastVoxel(from,delta.normalize(),range)){if(iceShot(m,false))m.atk=2.1;}}else if(chasing&&d<1.3&&Math.abs(P.pos.y-m.y)<2&&m.atk<=0){m.atk=1.4;damage(CFG.difficulty==='hard'?3:CFG.difficulty==='easy'?1:2);if(m.name==='frostbite')cmdEffects.freezing={left:5,amp:0};}}
}
let lastMelee=-Infinity;
function meleeDamage(base,elapsed,period,falling){const charge=clamp(elapsed/period,0,1);return base*(.2+.8*charge*charge)*(falling&&charge>.9?1.5:1);}
let lastCrit=false;
function meleePeriod(){const id=hotbar[sel],R=inv[id]>0?REG[id]:null,n=R?.mc||'';return n.endsWith('_axe')?1:n.endsWith('_sword')?.625:n==='mace'?1.67:.5;}
function currentMelee(){if(CFG.mode==='creative'){lastCrit=false;return 20;}const id=hotbar[sel],R=inv[id]>0?REG[id]:null,period=meleePeriod(),now=simT;lastCrit=!P.onGround&&P.vel.y<-.08&&!P.inWater&&!P.sprint;const hit=meleeDamage(R?.weapon||1,now-lastMelee,period,lastCrit);lastMelee=now;return hit;}
function mcRayMob(o,d,m,reach){let low=0,high=reach;const r=Math.max(.16,m.width*.58),min=[m.x-r,m.y,m.z-r],max=[m.x+r,m.y+m.height,m.z+r];for(let i=0;i<3;i++){const a=['x','y','z'][i];if(Math.abs(d[a])<1e-8){if(o[a]<min[i]||o[a]>max[i])return null;continue;}let l=(min[i]-o[a])/d[a],h=(max[i]-o[a])/d[a];if(l>h)[l,h]=[h,l];low=Math.max(low,l);high=Math.min(high,h);if(low>high)return null;}return low;}
function mcHit(o,d){let best=null,dist=CFG.mode==='creative'?5:3;for(const m of mcSummons){const t=mcRayMob(o,d,m,dist);if(t!==null&&t<dist){best=m;dist=t;}}if(!best||raycastVoxel(o,d,dist))return false;best.hp-=currentMelee();best.hitT=.25;if(!best.fly&&!best.object)best.vy=Math.max(best.vy||0,3.2);spawnBurst(best.x,best.y+best.hitY,best.z,lastCrit?[1,.88,.22]:[.65,.24,.20],lastCrit?14:6,lastCrit?.75:.45,lastCrit?2.2:1.2);const kx=best.x+d.x*.35,kz=best.z+d.z*.35;if(!best.object&&mobSpace(kx,best.y,kz,best)){best.x=kx;best.z=kz;}useTool();S.bonk();if(best.hp<=0){scene.remove(best.g);mcSummons.splice(mcSummons.indexOf(best),1);if(CFG.mode==='survival'){addXP(10);if(best.hostile){counters.hunters++;const drop={creeper:'gunpowder',skeleton:'bone',stray:'arrow',spider:'string',zombie:'rotten_flesh',enderman:'ender_pearl'}[best.name];if(drop)addItem(MC_IDS[drop],1,true);}else if(!best.object){const food={cow:'beef',pig:'porkchop',chicken:'chicken',sheep:'mutton',rabbit:'rabbit'}[best.name];if(food)addItem(MC_IDS[food],1,true);if(best.name==='cow')addItem(MC_IDS.leather,1,true);if(best.name==='chicken')addItem(MC_IDS.feather,1,true);if(best.name==='sheep'&&MC_IDS.white_wool)addItem(MC_IDS.white_wool,1);}}}return true;}
const mcOptions=[['spawnMobs','Natural mobs',true],['mobCap','Entity limit',24,4,64,4],['scale','Resolution scale',1,.5,1.5,.25],['brightness','Brightness',1,.5,2,.1],['ao','Ambient occlusion',true],['bob','View bobbing',true],['fog','Distance fog',true],['crosshair','Crosshair',true],['heldItem','Show held item',true],['autosave','Autosave interval (sec)',25,10,120,5],['fpsCap','Frame limit (0 = unlimited)',0,0,120,15],['showWeather','Weather particles',true],['waterOpacity','Water opacity',.72,.3,1,.05],['showHand','Hand sway',true],['invertY','Invert mouse Y',false],['showHud','Show HUD',true]];
function mcSync(){for(const [k,label,def] of mcOptions){const el=$('mc_'+k);if(!el)continue;if(typeof def==='boolean')el.checked=CFG[k];else{el.value=CFG[k];$('mc_'+k+'_v').textContent=CFG[k];}}mcApply();}
function mcApply(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,CFG.quality==='low'?1:CFG.quality==='high'?2:1.5)*CFG.scale);$('cross').style.visibility=CFG.crosshair?'visible':'hidden';$('hud').style.visibility=CFG.showHud?'visible':'hidden';}
function mcBind(){for(const [k,label,def] of mcOptions){const el=$('mc_'+k);el.onchange=()=>{CFG[k]=typeof def==='boolean'?el.checked:Number(el.value);if(typeof def!=='boolean')$('mc_'+k+'_v').textContent=CFG[k];mcApply();if(k==='ao'){for(const r of chunks.values())if(r.built){dropMeshes(r);r.built=false;}lastCCX=1e9;}persistSettings();};}const search=$('mcMobSearch'),select=$('mcMobSelect');function fill(){select.replaceChildren();for(const n of MC_ENTITIES.filter(n=>n.includes(search.value.trim().toLowerCase().replace(/ /g,'_')))){const opt=document.createElement('option');opt.value=n;opt.textContent=mcPretty(n);select.append(opt);}}search.oninput=fill;fill();$('mcSummon').onclick=()=>{if(CFG.mode!=='creative'||!worldReady||ST==='title'){$('mcMobStatus').textContent='Enter a world in Creative mode first.';return;}const x=P.pos.x-Math.sin(P.yaw)*4,z=P.pos.z-Math.cos(P.yaw)*4;$('mcMobStatus').textContent=mcSpawn(select.value,x,z)?'Spawned '+mcPretty(select.value)+' · '+mcSummons.length+' entities':'No safe ground or entity limit reached.';};$('mcClear').onclick=()=>{if(CFG.mode==='creative'){mcClear();$('mcMobStatus').textContent='Summoned entities cleared.';}};}

let horizonEnemies=[],horizonSpawn=0,horizonUI=0,horizonTravel=0,horizonHome=null,horizonSand=[],horizonSandT=0;
const horizonGeo={};function horizonBox(w,h,d,c){const key=[w,h,d,c].join('/');if(!horizonGeo[key])horizonGeo[key]=[new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c})];const m=new THREE.Mesh(...horizonGeo[key]);m.castShadow=true;return m;}
function spawnHorizonEnemy(){const ang=rnd()*Math.PI*2,r=11+rnd()*10,x=P.pos.x+Math.cos(ang)*r,z=P.pos.z+Math.sin(ang)*r,gy=groundY(x,z,columnInfo(x,z).h+2);if(gy===null||gy<=WATER_Y)return;const g=new THREE.Group();const torso=horizonBox(.55,.66,.33,0x35464b);torso.position.y=1.03;g.add(torso);const head=horizonBox(.43,.43,.42,0x556e46);head.position.y=1.58;g.add(head);for(const xx of [-.11,.11]){const eye=horizonBox(.065,.05,.018,0xffa452);eye.position.set(xx,1.61,-.218);g.add(eye);}const legs=[];for(const sign of [-1,1]){const l=horizonBox(.22,.62,.23,0x303238);l.position.set(sign*.16,.33,0);g.add(l);legs.push(l);const arm=horizonBox(.18,.58,.19,0x556e46);arm.position.set(sign*.38,1.0,0);g.add(arm);legs.push(arm);}g.position.set(x,gy,z);scene.add(g);horizonEnemies.push({g,x,y:gy,z,hp:CFG.difficulty==='hard'?10:6,legs,t:0,atk:0});}
function horizonCombat(dt){const night=Math.sin(worldT*Math.PI*2)<-.09;horizonSpawn-=dt;if(night&&CFG.difficulty!=='peaceful'&&!invulnerable()&&horizonSpawn<=0&&horizonEnemies.length<(CFG.difficulty==='hard'?9:5)){horizonSpawn=5+rnd()*5;spawnHorizonEnemy();}for(let i=horizonEnemies.length-1;i>=0;i--){const c=horizonEnemies[i],dx=P.pos.x-c.x,dz=P.pos.z-c.z,dist=Math.hypot(dx,dz);if(dist>55||CFG.difficulty==='peaceful'||(!night&&rnd()<dt*.2)){scene.remove(c.g);horizonEnemies.splice(i,1);continue;}c.atk-=dt;c.t+=dt*8;if(invulnerable())continue;if(dist>.95){const speed=CFG.difficulty==='hard'?2.6:1.9,nx=c.x+dx/dist*speed*dt,nz=c.z+dz/dist*speed*dt,gy=groundY(nx,nz,c.y+1);if(gy!==null&&Math.abs(gy-c.y)<1.3&&getBlock(Math.floor(nx),Math.floor(gy),Math.floor(nz))!==19){c.x=nx;c.z=nz;c.y=gy;}c.g.rotation.y=Math.atan2(-dx,-dz);for(let j=0;j<c.legs.length;j++)c.legs[j].rotation.x=Math.sin(c.t+(j<2?0:Math.PI))*.5;}else if(c.atk<=0&&Math.abs(P.pos.y-c.y)<1.5){c.atk=1.2;damage(CFG.difficulty==='hard'?3:CFG.difficulty==='easy'?1:2);}c.g.position.set(c.x,c.y,c.z);}}
function horizonHit(o,d){let hit=null,dist=CFG.mode==='creative'?5:3;for(const c of horizonEnemies){const v=V3(c.x-o.x,c.y+1-o.y,c.z-o.z),t=v.dot(d);if(t>0&&t<dist&&v.addScaledVector(d,-t).length()<.65){hit=c;dist=t;}}if(!hit)return false;const wall=raycastVoxel(o,d,dist);if(wall)return false;hit.hp-=currentMelee();hit.hp-=skillLevel("hunters")*.1;S.bonk();spawnBurst(hit.x,hit.y+1,hit.z,lastCrit?[1,.88,.22]:[.7,.25,.2],lastCrit?16:12,.7,2);if(hit.hp<=0){scene.remove(hit.g);horizonEnemies.splice(horizonEnemies.indexOf(hit),1);counters.hunters++;addXP(20);addItem(100,2);bumpQuest();}return true;}
function bonkAt(o,d){if(isSpectator())return false;if(mcHit(o,d)||horizonHit(o,d)){exhaust(.1);return true;}
 const reach=CFG.mode==='creative'?5:3;
 let best=null,bestT=1e9;
 for(const c of critters){
  const cx=c.x-o.x,cy=c.y+.7-o.y,cz=c.z-o.z;
  const t=cx*d.x+cy*d.y+cz*d.z;
  if(t<0||t>reach||t>bestT)continue;
  const px2=o.x+d.x*t,py=o.y+d.y*t,pz=o.z+d.z*t;
  const ddx=px2-c.x,ddy=py-(c.y+.7),ddz=pz-c.z;
  if(ddx*ddx+ddy*ddy+ddz*ddz<.75){best=c;bestT=t;}
 }
 if(!best||raycastVoxel(o,d,bestT))return false;
 best.hp-=currentMelee();best.hitT=.3;
 best.yaw=Math.atan2(-(best.z-o.z),best.x-o.x)+ (rnd()-.5)*.6;
 best.state='walk';best.t=1.2;best.vy=3.4;
 S.bonk();S.oink();
 bump('bonks',1);
 spawnBurst(best.x,best.y+.8,best.z,lastCrit?[1,.88,.22]:[1,.6,.6],lastCrit?14:8,.6,2);
 if(best.hp<=0){
  spawnBurst(best.x,best.y+.7,best.z,[.95,.95,.95],20,.9,3);
  S.poof();addItem(105,2);
  for(let i=0;i<3;i++)spawnOrb(best.x,best.y+.8,best.z,2);
  scene.remove(best.g);scene.remove(best.blob);
  critters.splice(critters.indexOf(best),1);
 }
 return true;
}
let celebration=[];
function fireworks(){
 for(let i=0;i<7;i++)celebration.push({t:.3+i*.45,x:P.pos.x+(rnd()-.5)*10,y:P.pos.y+6+rnd()*5,z:P.pos.z+(rnd()-.5)*10,
  col:[rnd(),rnd(),rnd()].map(v=>.5+v*.5)});
}

/* ============================== PLAYER / GAME STATE ============================== */
let ST='title',worldReady=false,uiOpen=false,panelReturn='title',locked=false,fallbackLook=false,
 seedStr='',worldT=.06,dayCount=1,simT=0,spawnV=null,pendingPlayer=null,
 autosaveT=0,torchT=0,questT=0,critT=0,hudT=0,fpsN=0,fpsT=0,fps=60,perfWarned=false,
 nightActive=false,diedThisNight=false,prevElev=1,welcomed=false,deathT=0,hurtFlash=0,shakeT=0;
const P={pos:V3(0,30,0),vel:V3(0,0,0),yaw:0,pitch:0,onGround:false,hp:20,air:10,xp:0,level:1,
 fly:false,sprint:false,sneak:false,inWater:false,headWater:false,fallDist:0,coyote:0,jumpBuf:0,
 bobT:0,bobAmt:0,stride:0,invuln:0,sinceDmg:99,regenT:0,drownT:0,hitWall:false,prevGround:false,eye:1.62,height:1.8,crawl:false,glide:false,climb:false,swimPose:false,boost:0,stroke:0};
let inv={},hotbar=Array(9).fill(0),sel=0,counters={},qDone=new Set();
let stationData=Object.create(null),toolWear=Object.create(null),stationHit=null,armorSlots={helmet:0,chestplate:0,leggings:0,boots:0};
let deathDrops=[];
function clearDropMeshes(){for(const d of deathDrops)if(d.mesh){scene.remove(d.mesh);d.mesh=null;}}
function dropHeldItem(all){
 const id=hotbar[sel];if(!id||(CFG.mode!=='creative'&&!(inv[id]>0)))return;
 const qty=CFG.mode==='creative'?(all?64:1):Math.min(inv[id],all?inv[id]:1);
 if(CFG.mode!=='creative'&&!takeItems([[id,qty]]))return;
 const d=lookDir(),px=P.pos.x+d.x*1.1,pz=P.pos.z+d.z*1.1,py=Math.max(MIN_Y+1,P.pos.y+.3);
 const col=REG[id]?.c?((REG[id].c[0]<<16)|(REG[id].c[1]<<8)|REG[id].c[2]):0xc79855;
 deathDrops.push({x:px,y:py,z:pz,items:{[id]:qty},life:300,delay:.85,thrown:true,col,mesh:null});
 swingT=.2;S.click();
}
let markedDrop=null, guideClock=0, kits=[null,null,null], lastBar=null
function gearCount(items){return Object.values(items).reduce((a,b)=>a+b,0)}
function gearTime(t){const n=Math.ceil(t);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function gearDistance(d){return Math.hypot(d.x-P.pos.x,d.y-P.pos.y,d.z-P.pos.z)}
function gearCoords(d){return [d.x,d.y,d.z].map(Math.floor).join(' / ')}
function gearList(host,items){
 host.replaceChildren()
 for(const [id,n] of Object.entries(items).sort((a,b)=>b[1]-a[1])){
  if(!REG[id]||!n)continue
  const row=document.createElement('span'),img=document.createElement('img')
  img.src=iconURL(+id);img.alt='';row.append(img,document.createTextNode(REG[id].name+' ×'+n));host.append(row)
 }
}
function validBar(bar){return Array.isArray(bar)&&bar.length===9?bar.map(i=>Number.isInteger(i)&&REG[i]?i:0):null}
function gearDeath(){
 const lost=hardcore||CFG.keepItems!==true,items={...inv}
 for(const id of Object.values(armorSlots))if(id)items[id]=(items[id]||0)+1
 const total=gearCount(items)
 const canDrop=lost&&!hardcore&&total>0&&insideWorld(P.pos.x,P.pos.z)&&P.pos.y>=MIN_Y&&P.pos.y<WH
 if(canDrop){
  const d={x:P.pos.x,y:P.pos.y,z:P.pos.z,items,life:300,delay:2,waitForExit:gearDistance(spawnV)<2.5,mesh:null,bar:hotbar.slice(),worn:{...armorSlots}}
  deathDrops.push(d);markedDrop=d;guideClock=0
 }
 if(lost){
  inv={};hotbar=Array(9).fill(0);armorSlots={helmet:0,chestplate:0,leggings:0,boots:0}
  craftSelected=0;craftCells.fill(0);updateArmor();updateHotbarDOM()
 }
 const title=$('gearOutcome'),note=$('gearNote')
 title.textContent=hardcore?'Hardcore run ended':!lost?'Inventory kept':!total?'Empty inventory':canDrop?total+' items dropped':'Items lost outside the world'
 note.textContent=hardcore?'Spectator mode only.':!lost?'Your equipment and hotbar are intact.':!total?'There was nothing to drop.':canDrop?'You have 5 minutes of play to recover your gear. '+(markedDrop.waitForExit?'Walk 3 blocks away and return.':'Follow the amber arrow after respawning.'):'No recovery stash could be placed.'
 gearList($('gearItems'),items)
 $('dStats').textContent='Day '+dayCount+'   ·   Level '+P.level+'   ·   XYZ '+gearCoords(P.pos)
}
function gearGuide(){
 const hud=$('gearHud')
 if(!markedDrop||!deathDrops.includes(markedDrop))markedDrop=deathDrops.slice().reverse().find(d=>!d.thrown)
 const d=markedDrop
 hud.hidden=!d||invulnerable()||CFG.gearGuide===false
 if(hud.hidden)return
 const dx=d.x-P.pos.x,dz=d.z-P.pos.z,dy=d.y-P.pos.y
 $('gearDir').style.transform='rotate('+(Math.atan2(dx,-dz)+P.yaw+(d.waitForExit?Math.PI:0))+'rad)'
 $('gearRange').textContent=d.waitForExit?'Step 3 blocks away':gearDistance(d)<1.8?(d.delay>0?'Picking up…':'Make room in stack'):'Gear · '+Math.ceil(gearDistance(d))+' m'+(Math.abs(dy)>1.5?' · '+Math.round(Math.abs(dy))+(dy>0?' up':' down'):'')
 $('gearClock').textContent=gearTime(d.life)
 hud.classList.toggle('urgent',d.life<=60)
 $('gearLife').style.width=(d.life/3)+'%'
}
function gearTravel(){
 const el=$('gearTravel');el.replaceChildren()
 const drops=deathDrops.filter(d=>!d.thrown).reverse()
 if(!drops.length)return
 const heading=document.createElement('strong');heading.textContent='Dropped gear · '+drops.length;el.append(heading)
 for(const d of drops){
  const line=document.createElement('details'),summary=document.createElement('summary'),btn=document.createElement('button'),list=document.createElement('div')
  list.className='gearItems';gearList(list,d.items)
  summary.textContent=(d===markedDrop?'◆ ':'')+gearTime(d.life)+' · '+Math.ceil(gearDistance(d))+' m · '+gearCount(d.items)+' items · XYZ '+gearCoords(d)
  btn.className='mcbtn';btn.textContent='Track this stash'
  btn.onclick=()=>{markedDrop=d;CFG.gearGuide=true;persistSettings();gearGuide();closePanel()}
  line.append(summary,list,btn);el.append(line)
 }
}
function gearCrate(){
 const group=new THREE.Group()
 const part=(w,h,d,c,x,y,z)=>{let b=horizonBox(w,h,d,c);b.position.set(x,y,z);group.add(b)}
 part(.66,.43,.48,0x683923,0,0,0);part(.71,.13,.53,0xd18741,0,.22,0)
 for(const x of [-.22,.22])part(.068,.53,.55,0x27313e,x,.035,0)
 part(.13,.15,.04,0xffd363,0,.1,.27)
 const gem=horizonBox(.17,.17,.17,0xffc949);gem.position.y=.59;gem.rotation.z=Math.PI/4;gem.rotation.x=.55;group.add(gem)
 return group
}
function recoverDropTick(dt){
 if(ST!=='playing'||uiOpen)return
 for(let i=deathDrops.length-1;i>=0;i--){
  const d=deathDrops[i];d.life-=dt;if(d.delay>0)d.delay=Math.max(0,d.delay-dt)
  if(d.life<=0){if(d.mesh)scene.remove(d.mesh);deathDrops.splice(i,1);if(!d.thrown)toast('Gear expired at '+gearCoords(d),{icon:MC_IDS.chest});continue}
  const distance=gearDistance(d)
  if(distance<48&&!d.mesh){d.mesh=d.thrown?horizonBox(.24,.24,.24,d.col||0xc79855):gearCrate();scene.add(d.mesh)}
  if(d.mesh){d.mesh.visible=distance<48;d.mesh.position.set(d.x,d.y+.35+Math.sin(simT*3+i)*.07,d.z);d.mesh.rotation.y=simT*(d.thrown?1.6:.45)}
  if(d.waitForExit&&distance>=2.5)d.waitForExit=false
  if(d.waitForExit||d.delay>0||(!d.thrown&&invulnerable())||distance>=1.8)continue
  let taken=0
  for(const [slot,id] of Object.entries(d.worn||{})){
   if(!id||!d.items[id]||armorSlots[slot]||REG[id]?.armor!==slot)continue
   armorSlots[slot]=id;d.worn[slot]=0;if(!--d.items[id])delete d.items[id];taken++
  }
  const returned=[]
  for(const [id,n] of Object.entries(d.items)){
   const qty=Math.min(n,999-(inv[id]||0));if(qty<=0)continue
   inv[id]=(inv[id]||0)+qty;returned.push(+id);taken++
   d.items[id]-=qty;if(!d.items[id])delete d.items[id]
  }
  if(taken){
   if(d.bar)d.bar.forEach((id,j)=>{if(id&&returned.includes(id)&&!hotbar[j]&&!hotbar.includes(id))hotbar[j]=id})
   for(const id of returned){
    const r=REG[id];if(!r||hotbar.includes(id)||!(isPlaceable(id)||r.tool||r.weapon||r.food||r.usable||cropBySeed.has(id)||id===MC_IDS.bone_meal))continue
    const slot=hotbar[sel]?hotbar.indexOf(0):sel;if(slot>=0)hotbar[slot]=id
   }
   updateArmor();updateHotbarDOM()
  }
  if(!Object.keys(d.items).length){
   if(d.mesh)scene.remove(d.mesh);deathDrops.splice(i,1)
   if(!d.thrown)toast('Gear recovered',{icon:MC_IDS.chest});else S.pop()
  }
  if(taken&&!d.thrown)saveGame(false)
 }
 guideClock-=dt
 if(guideClock<=0){guideClock=.08;gearGuide()}
}
function gearPanel(){
 const row=$('gearSlots');row.replaceChildren()
 hotbar.forEach((id,j)=>{
  const b=document.createElement('button');b.type='button';b.textContent=j+1;b.classList.toggle('chosen',j===sel)
  b.title='Slot '+(j+1)+' · '+(id?REG[id].name:'Empty');b.setAttribute('aria-label',b.title)
  if(id){const img=document.createElement('img');img.src=iconURL(id);img.alt='';b.append(img)}
  b.onclick=()=>{sel=j;updateHotbarDOM();$('invSlotN').textContent=j+1;gearPanel()};row.append(b)
 })
 $('gearUndo').disabled=!lastBar;$('gearApply').disabled=!kits[+$('gearKit').value]
 $('gearBest').hidden=CFG.mode==='creative'
 $('gearSave').disabled=!hotbar.some(Boolean)
}
function gearApply(bar){
 lastBar=hotbar.slice()
 hotbar=bar.map(id=>id&&(CFG.mode==='creative'||inv[id]>0)?id:0)
 const missing=bar.filter((id,j)=>id&&!hotbar[j]).length
 $('gearMsg').textContent=missing?missing+' unavailable slots left empty.':'Hotbar updated.'
 updateHotbarDOM();gearPanel()
}
function gearBind(){
 $('gearSort').onchange=()=>{mcInvPage=0;renderInventory()}
 $('gearKit').onchange=gearPanel
 $('gearApply').onclick=()=>{const bar=kits[+$('gearKit').value];if(bar)gearApply(bar)}
 $('gearSave').onclick=()=>{kits[+$('gearKit').value]=hotbar.slice();gearPanel();$('gearMsg').textContent='Layout saved in this world.';saveGame(false)}
 $('gearUndo').onclick=()=>{if(lastBar)gearApply(lastBar);lastBar=null;gearPanel()}
 $('gearBest').onclick=()=>{
  if(CFG.mode==='creative')return
  let n=0
  for(const slot of Object.keys(armorSlots)){
   const old=armorSlots[slot]
   if(old&&((inv[old]||0)>=999||REG[old].mc==='elytra'))continue
   const id=Object.keys(inv).map(Number).filter(i=>inv[i]>0&&REG[i]?.armor===slot).sort((a,b)=>REG[b].defense-REG[a].defense)[0]
   if(!id||!(REG[id].defense>(REG[old]?.defense||0)))continue
   if(!--inv[id])delete inv[id];if(old)inv[old]=(inv[old]||0)+1
   armorSlots[slot]=id;n++
  }
  hotbar=hotbar.map(i=>inv[i]?i:0);updateArmor();updateHotbarDOM();renderInventory()
  $('gearMsg').textContent=n?'Upgraded '+n+' armor slot'+(n===1?'':'s')+'.':'No stronger armor available.'
 }
 $('guideToggle').onchange=e=>{CFG.gearGuide=e.target.checked;persistSettings();gearGuide()}
}
function armorPoints(){return Object.values(armorSlots).reduce((a,id)=>a+(REG[id]?.defense||0),0);}
function updateArmor(){const e=$('armorHUD');if(!e)return;const n=armorPoints();e.hidden=invulnerable()||!n;if(e.dataset.points===String(n))return;e.dataset.points=n;e.setAttribute('aria-label','Armor '+n+'/20');e.title='Armor '+n+'/20';e.replaceChildren();for(let i=0;i<10;i++){const a=document.createElement('span');a.className='armorIcon '+(n-i*2>=2?'full':n-i*2===1?'half':'empty');e.append(a);}}
function equipArmor(id){const slot=REG[id]?.armor;if(!slot||!inv[id])return;if(armorSlots[slot]&&(inv[armorSlots[slot]]||0)>=999)return;const old=armorSlots[slot];if(takeItems([[id,1]])){armorSlots[slot]=id;if(old)addItem(old,1,true);}updateArmor();renderInventory();}
function resetCounters(){counters={log:0,stone:0,crafts:0,torchPlaced:0,placed:0,deep:0,sky:0,nights:0,diamond:0,bonks:0,mined:0,hunters:0,walked:0};}
resetCounters();
function addItem(id,n,silent){
 inv[id]=Math.min(999,(inv[id]||0)+n);
 if((isPlaceable(id)||REG[id].tool||REG[id].weapon||REG[id].food||REG[id].usable||cropBySeed.has(id)||id===MC_IDS.bone_meal)&&hotbar.indexOf(id)<0){
  const slot=(inv[hotbar[sel]]||0)===0?sel:hotbar.findIndex(i=>(inv[i]||0)===0);if(slot>=0)hotbar[slot]=id;
 }
 updateHotbarDOM();
 if(!silent){showItemName(REG[id].name);pulseSlot(hotbar.indexOf(id));}
 if(uiOpen&&currentPanel==='inv')renderInventory();
}
function takeItems(list){
 for(const [id,n] of list)if((inv[id]||0)<n)return false;
 for(const [id,n] of list){inv[id]-=n;if(inv[id]<=0){delete inv[id];document.body.classList.toggle('classic-survival',CFG.classicSurvival!==false);if(CFG.mode!=='creative')hotbar=hotbar.map(k=>k===id?0:k);}}
 updateHotbarDOM();return true;
}
function addXP(v){
 P.xp+=v;
 const nl=Math.floor(P.xp/60)+1;
 if(nl>P.level){P.level=nl;S.level();toast('Level '+nl+'!',{icon:22,gold:true});if(nl%5===0)fireworks();}
 updateXPDOM();
}
function damage(n,physical=true){
 if(invulnerable()||P.invuln>0||ST!=='playing')return;
 const ap=armorPoints();if(ap&&physical)n*=1-Math.min(20,Math.max(ap/5,ap-n/2))/25;P.hp=Math.max(0,P.hp-n);P.invuln=.6;P.sinceDmg=0;
 hurtFlash=1;shakeT=.35;S.hurt();updateHearts();
 $('hearts').classList.remove('shake');void $('hearts').offsetWidth;$('hearts').classList.add('shake');
 if(P.hp<=0){
 const tid=MC_IDS.totem_of_undying;
 if(tid&&inv[tid]>0&&takeItems([[tid,1]])){
  P.hp=8;P.invuln=2.5;P.air=10;P.fallDist=0;S.level();updateHearts();updateAir();
  spawnBurst(P.pos.x,P.pos.y+1,P.pos.z,[.96,.85,.24],28,1.4,3);
  toast('Totem of Undying saved you!',{icon:tid,gold:true});
  return;
 }
 die();
}
}
function die(){
 if(ST!=='playing')return;
 ST='dead';deathT=0;if(hardcore){hardcoreDead=true;try{window.OrbitStorage.setItem(accountScope("voxelcraft.hardcoreEnded."+slotID),"1")}catch{}enforceHardcore();}diedThisNight=true;cancelTrial('Trial failed: you died.');
 S.death();
 miningHeld=false;placeHeld=false;
 exitLock();
 P.xp=Math.max(0,P.xp-15);P.level=Math.floor(P.xp/60)+1;
 gearDeath();
 if(hardcore){$('bRespawn').textContent='Spectate World';saveGame(false);}else {$('bRespawn').textContent='Respawn';saveGame(false);}
 $('death').classList.remove('hidden');
 $('hud').classList.add('hidden');$('touchUI').classList.add('hidden');
}
function respawn(){
 if(hardcoreDead){enforceHardcore();applyMode();$('death').classList.add('hidden');ST='playing';$('hud').classList.remove('hidden');if(TOUCH)$('touchUI').classList.remove('hidden');requestLock();return;}
 saturation=25;exhaustion=0;terra.food=100;terra.water=100;terra.energy=100;P.pos.copy(spawnV);P.vel.set(0,0,0);P.hp=20;P.air=10;P.fallDist=0;P.fly=false;P.inWater=P.headWater=P.sneak=false;resetMovement();P.drownT=0;P.jumpBuf=P.coyote=0;syncWaterTouch();deathT=0;
 updateHearts();updateAir();updateXPDOM();
 $('death').classList.add('hidden');
 ST='playing';
 $('hud').classList.remove('hidden');if(TOUCH)$('touchUI').classList.remove('hidden');
 requestLock();
 gearGuide();toast('Respawned at spawn',{icon:1});
}
function findSpawn(){if(terrainProfile===8)return V3(8.5,66.01,16.5);
 let fallback=null;for(let r=0;r<40;r++)for(let a=0;a<Math.max(1,r*5);a++){const ang=a/Math.max(1,r*5)*Math.PI*2,x=Math.round(Math.cos(ang)*r*3),z=Math.round(Math.sin(ang)*r*3),inf=columnInfo(x,z);if(inf.h<=WATER_Y+1||inf.b===4)continue;let flat=true;for(let dx=-2;dx<=2;dx+=2)for(let dz=-2;dz<=2;dz+=2)if(Math.abs(columnInfo(x+dx,z+dz).h-inf.h)>1)flat=false;if(!flat)continue;let clear=true;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let y=inf.h+1;y<=inf.h+8;y++)if(getBlock(x+dx,y,z)!==0)clear=false;if(clear&&isSolid(getBlock(x,inf.h,z)))return V3(x+.5,inf.h+1.01,z+.5);if(!fallback&&getBlock(x,inf.h+1,z)===0&&getBlock(x,inf.h+2,z)===0)fallback=V3(x+.5,inf.h+1.01,z+.5);}
 if(fallback)return fallback;return V3(.5,safeSurface(0,0)+.05,.5);
}
/* ============================== INPUT ============================== */
const keys={};
let miningHeld=false,placeHeld=false,placeT=0,digT=0,mineProg=0,mineKey='',crCreativeT=0,bonkCd=0,
 lookDX=0,lookDY=0,joyX=0,joyY=0,joyMag=0,touchLook=null,dragLook=null,lastSpace=0,lastFwd=0,sprintLatch=false,swingT=0,swingHold=false;
function safeSurface(x,z){x=Math.floor(x);z=Math.floor(z);const r=ensureData(x>>4,z>>4);for(let y=Math.min(WH-1,r.maxY);y>=MIN_Y;y--){if(isSolid(getBlock(x,y,z))||fluidKind(getBlock(x,y,z))==='water')return y+1.02;}return 3;}
function travelTo(x,z){if(!invulnerable()){$('travelMessage').textContent='Switch to Creative or Spectator first.';return;}if(!insideWorld(x,z)){$('travelMessage').textContent='Coordinates outside world border.';return;}x=Math.floor(x)+.5;z=Math.floor(z)+.5;mcClear();for(const c of horizonEnemies)scene.remove(c.g);horizonEnemies=[];for(const c of critters){scene.remove(c.g);scene.remove(c.blob);}critters.length=0;for(const o of orbs)scene.remove(o.m);orbs.length=0;parts.length=0;horizonSand=[];P.pos.set(x,safeSurface(x,z)+.1,z);P.vel.set(0,0,0);P.fallDist=0;lastCCX=1e9;streamChunks(Math.floor(x)>>4,Math.floor(z)>>4,1);camera.position.set(P.pos.x,P.pos.y+P.eye,P.pos.z);saveGame(false);$('travelInfo').textContent='Current position: '+[P.pos.x,P.pos.y,P.pos.z].map(Math.floor).join(', ');$('travelMessage').textContent='Teleported. Resume to explore.';}
function zoomActive(){const zk=CFG.moveLayout==='zqsd'?'KeyBracketRight':'KeyZ';return ST==='playing'&&!uiOpen&&!!keys[zk];}
function requestLock(){
 if(TOUCH||fallbackLook)return;
 const c=$('c');
 if(!c.requestPointerLock){enableFallback();return;}
 try{const p=c.requestPointerLock();if(p&&p.catch)p.catch(()=>showHint('Click the game screen to capture mouse · Esc to release',4));}
 catch(e){showHint('Click the game screen to capture mouse · Esc to release',4);}
}
function exitLock(){if(document.pointerLockElement)document.exitPointerLock();}
function enableFallback(){
 if(fallbackLook)return;fallbackLook=true;$('dragAim').checked=true;
 showHint('Mouse capture unavailable — hold RIGHT mouse to look around. Quick right-click places, left-click mines.',9);
}
function applyLook(dx,dy){
 const s=CFG.sens*.0022*(TOUCH?1.7:1)*(zoomActive()?.35:1);
 P.yaw-=dx*s;P.pitch=clamp(P.pitch-dy*s*(CFG.invertY?-1:1),-Math.PI/2+.01,Math.PI/2-.01);
 lookDX+=dx;lookDY+=dy;
}
function eyePos(){return V3(P.pos.x,P.pos.y+P.eye,P.pos.z);}
function lookDir(){return V3(0,0,-1).applyEuler(new THREE.Euler(P.pitch,P.yaw,0,'YXZ'));}
function activeInput(){return ST==='playing'&&!uiOpen&&(locked||TOUCH||fallbackLook);}
function stationKey(h){return [h.x,h.y,h.z].join(',');}
function tableRecipe(r){return [9,103,22,MC_IDS.crafting_table].includes(r.out[0])&&r.ins.every(a=>a[1]<=4);}
function isFurnaceRecipe(r){return r.furnace===true||/^(Glass \(fire-sand\)|Stone \(refired\)|Smelt Iron|Cook Meat|Fire Clay Bricks|Charcoal Kiln|Kiln-fired bricks)$/.test(r.name);}
function nearTable(){return !!(stationHit&&stationHit.kind==='table'&&Math.hypot(P.pos.x-stationHit.x-.5,P.pos.y-stationHit.y,P.pos.z-stationHit.z-.5)<6&&getBlock(stationHit.x,stationHit.y,stationHit.z)===MC_IDS.crafting_table);}
function interactStation(h){if(stateInteract(h))return true;const n=REG[h.id]?.mc||'';if(n==='crafting_table'){stationHit={...h,kind:'table'};openPanel('inv');return true;}if(/_bed$/.test(n)){placeHeld=false;if(n!=="straw_bed")spawnV=V3(h.x+.5,h.y+1.02,h.z+.5);if(Math.sin(worldT*Math.PI*2)<-.09){dayCount++;worldT=.06;toast('Slept until morning',{icon:h.id});}else toast(n==='straw_bed'?'Sleep at night · respawn unchanged':'Respawn point set · sleep at night',{icon:h.id});saveGame(false);return true;}if(!['chest','trapped_chest','barrel','furnace','blast_furnace','smoker'].includes(n))return false;stationHit={...h,kind:['chest','trapped_chest','barrel'].includes(n)?'chest':'furnace'};openPanel('station');return true;}
function useTool(){if(CFG.mode!=='survival')return;const id=hotbar[sel],R=REG[id];if(!R||!inv[id]||!(R.tool||R.weapon||R.durability))return;const n=R.name.toLowerCase(),max=R.durability||(n.includes('diamond')?1561:n.includes('iron')?250:n.includes('wood')?59:131);toolWear[id]=(toolWear[id]||0)+1;if(toolWear[id]>=max){toolWear[id]=0;takeItems([[id,1]]);toast(R.name+' broke!',{icon:id});}}
function renderStation(){const root=$('stationBody');root.replaceChildren();if(!stationHit)return;const h=stationHit,key=stationKey(h);if(getBlock(h.x,h.y,h.z)!==h.id){root.textContent='This block is no longer here.';return;}const text=(v)=>{const e=document.createElement('p');e.textContent=v;root.append(e);return e;};const btn=(label,fn,disabled=false)=>{let b=document.createElement('button');b.className='mcbtn';b.textContent=label;b.disabled=disabled;b.onclick=fn;root.append(b);return b;};$('stationTitle').textContent=h.kind==='chest'?'Chest':'Furnace';if(CFG.mode==='creative'){text('Switch to Survival to use persistent storage and smelting.');return;}if(!stationData[key]&&Object.keys(stationData).length>=2048){text('Container limit reached. Empty and remove an older container.');return;}const st=stationData[key]||(stationData[key]={items:Object.create(null),job:null});if(h.kind==='chest'){text('Store or retrieve items. Up to 27 distinct stacks, 64 per stack.');const chestIds=Object.keys(st.items).map(Number).filter(id=>st.items[id]>0);if(chestIds.length>1)btn('Take All',()=>{for(const id of chestIds){const qty=Math.min(st.items[id],999-(inv[id]||0));if(qty>0){st.items[id]-=qty;if(!st.items[id])delete st.items[id];addItem(id,qty,true);}}renderStation();saveGame(false);});for(const id of chestIds){const n=st.items[id];btn('Take '+REG[id].name+' ×'+n,()=>{const qty=Math.min(n,999-(inv[id]||0));if(!qty)return;st.items[id]-=qty;if(!st.items[id])delete st.items[id];addItem(id,qty,true);renderStation();saveGame(false);});}for(const id of Object.keys(inv).map(Number)){if(!REG[id]||!inv[id])continue;btn('Store '+REG[id].name+' ×'+Math.min(inv[id],64-(st.items[id]||0)),()=>{let n=Math.min(inv[id],64-(st.items[id]||0));if(n>0&&takeItems([[id,n]])){st.items[id]=(st.items[id]||0)+n;renderStation();saveGame(false);}},(st.items[id]||0)>=64||(!st.items[id]&&Object.keys(st.items).length>=27));}}else{if(st.job){const job=st.job;const nowT=job.simEnd!==undefined?simT:Date.now(),endT=job.simEnd!==undefined?job.simEnd:job.end;let ready=nowT>=endT;text(ready?'Smelting complete. Collect output.':'Smelting… ready in '+Math.ceil(job.simEnd!==undefined?endT-nowT:(endT-nowT)/1000)+' s');btn('Collect '+REG[job.id].name+' ×'+job.qty,()=>{const curT=job.simEnd!==undefined?simT:Date.now();if(curT<endT)return;if((inv[job.id]||0)+job.qty>999)return;addItem(job.id,job.qty,true);st.job=null;renderStation();saveGame(false);},!ready);btn('Refresh',renderStation);}else{for(const r of RECIPES.filter(isFurnaceRecipe)){const can=r.ins.every(([id,n])=>(inv[id]||0)>=n);btn(r.name+' ×'+r.out[1]+' · 10 sec · '+r.ins.map(([id,n])=>REG[id].name+' '+n).join(', '),()=>{if(takeItems(r.ins)){st.job={id:r.out[0],qty:r.out[1],simEnd:simT+10};renderStation();saveGame(false);}},!can);}}}}
let rangedCooldown=0;
function rangedStrike(eye,dir,n){if(performance.now()<rangedCooldown)return;rangedCooldown=performance.now()+700;let range=28,best=null,pool=null;const wall=raycastVoxel(eye,dir,range);if(wall)range=wall.t;for(const a of [mcSummons,horizonEnemies])for(const m of a){const v=V3(m.x-eye.x,m.y+(m.hitY||1)-eye.y,m.z-eye.z),t=v.dot(dir);if(t>0&&t<range&&v.addScaledVector(dir,-t).length()<.8){range=t;best=m;pool=a;}}if(best){best.hp-={bow:6,crossbow:9,trident:8,snowball:0,egg:0,wind_charge:1}[n]||0;if(best.hp<=0){scene.remove(best.g);pool.splice(pool.indexOf(best),1);addXP(5);if(best.name==='creeper'||best.type==='creeper')addItem(MC_IDS.gunpowder,1,true);}}useTool();S.bonk();}
// Fieldworks: planted forest simulation, work light and creative volume selection.
const grove=new Map(), historyV=[];
let groveClock=0,corner=null,outlineV,workLight,readout='';
const saplingName=id=>/^(?!potted_).+_sapling$/.test(REG[id]?.mc||'')?REG[id].mc.slice(0,-8):'';
function trackTree(x,y,z,id){
 const k=[x,y,z].join();
 if(!saplingName(id)){grove.delete(k);return}
 if(!grove.has(k)&&grove.size<2048)grove.set(k,{x,y,z,age:0});
}
function growTree(x,y,z){
 const wood=saplingName(getBlock(x,y,z)),log=MC_IDS[wood+'_log'],leaf=MC_IDS[wood+'_leaves'];
 if(!wood||!log||!leaf||![1,2,MC_IDS.podzol,MC_IDS.moss_block].includes(getBlock(x,y-1,z)))return false;
 const h=4+Math.abs((x*17+z*31+y)%3),plan=[];
 if(y+h+1>=WH)return false;
 for(let j=0;j<=h+1;j++){
  const r=j<h-2?0:j<h?2:1;
  for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++){
   if(r&&Math.abs(i)+Math.abs(k)>r+1-(j===h+1?1:0))continue;
   const a=x+i,b=y+j,c=z+k,n=!i&&!k&&j<h?log:leaf;
   if(playerIntersectsBlock(a,b,c,n))return false;
   if((i||k||j)&&getBlock(a,b,c)!==0){if(n===log)return false;continue}
   plan.push([a,b,c,n]);
  }
 }
 if(plan.length<h+8)return false;
 for(const p of plan)setBlock(...p);
 spawnBurst(x+.5,y+h,z+.5,[.45,.82,.23],18,.8,2);return true
}
let trailStep=0,trailGem,trailText='';
const trailStops=[[8,5,'Windmill'],[3,6,'Flower beds'],[-4,4,'West cabin'],[14,9,'Pond dock'],[21,0,'East cottage']];
const valeGates=[[8,13],[8,8],[3,8],[-4,8],[-4,4],[-4,8],[3,8],[8,5],[8,10],[13,10],[13,7],[8,8],[8,16]];
let splits=[],previousSplits=[],splitNote="";
let racing=false,gateIndex=0,gateTime=0,gateLast=0,gateMesh;
function toggleRace(){
 if(racing){racing=false;return showHint('Gate race cancelled',2)}
 if(terrainProfile!==8||CFG.mode!=='survival')return showHint('Enter Sunmill Vale in Survival to race',3);
 if(trek)return showHint('Finish your trek or use Shift + O to cancel it',3);
 splits=[];previousSplits=[];splitNote='';
 try{previousSplits=JSON.parse(window.OrbitStorage.getItem(accountScope('vale.splits')))||[]}catch{}
 racing=true;gateIndex=gateTime=gateLast=0;
 let best=0;try{best=Number(window.OrbitStorage.getItem(accountScope('vale.pb')))}catch{}
 showHint('Cross the first ring to start'+(best?' • Best '+(best/1000).toFixed(2)+'s':''),3);
}
function gateTick(){
 if(terrainProfile!==8||CFG.mode!=='survival'||P.fly||!['playing','paused'].includes(ST))racing=false;
 if(gateMesh)gateMesh.visible=false;
 if(!racing||ST!=='playing'||uiOpen){gateLast=0;return}
 const now=performance.now();
 if(gateLast&&gateIndex)gateTime+=now-gateLast;
 gateLast=now;
 if(!gateMesh){
  gateMesh=new THREE.Mesh(new THREE.TorusGeometry(1.12,.085,6,20),new THREE.MeshBasicMaterial({color:0xffcb39}));
  scene.add(gateMesh);
 }
 const [x,z]=valeGates[gateIndex],dx=x+.5-P.pos.x,dz=z+.5-P.pos.z,dist=Math.hypot(dx,dz,66-P.pos.y);
 gateMesh.visible=true;gateMesh.position.set(x+.5,67.16,z+.5);gateMesh.rotation.y=Math.atan2(dx,dz);
 const badge=$('trailBadge');badge.hidden=false;trailText='';
 badge.textContent='◯ '+(gateIndex+1)+'/'+valeGates.length+' · '+(gateTime/1000).toFixed(1)+'s · '+Math.ceil(dist)+'m '+(Math.abs(dz)>1?(dz>0?'S':'N'):'')+(Math.abs(dx)>1?(dx>0?'E':'W'):'') +splitNote+' · O cancel';
 if(dist>=1.45)return;
 spawnBurst(x+.5,67,z+.5,[1,.8,.18],20,.85,2);
 splits.push(gateTime);
 if(gateIndex&&Number.isFinite(previousSplits[gateIndex])){const diff=(gateTime-previousSplits[gateIndex])/1000;splitNote=' · '+(diff>0?'+':'')+diff.toFixed(2)+'s vs best'}
 if(++gateIndex<valeGates.length)return;
 racing=false;gateMesh.visible=false;
 const key=accountScope('vale.pb');let record=Infinity;
 try{record=Number(window.OrbitStorage.getItem(key))||Infinity;if(gateTime<record){window.OrbitStorage.setItem(key,String(gateTime));window.OrbitStorage.setItem(accountScope('vale.splits'),JSON.stringify(splits))}}catch{}
 window.NexusAccount?.best('voxel_run',Math.max(1,120000-Math.round(gateTime)));
 window.OrbitProgress?.event('voyage',{id:'beacon:'+new Date().toLocaleDateString('en-CA')});
 showHint((gateTime<record?'Personal best! ':'Finish! ')+(gateTime/1000).toFixed(2)+'s • O to race again',5);
}
let mapKey='',marks=[],markIndex=-1;
let trek=null;
function beginTrek(){if(racing)return showHint('Finish your race or press O to cancel it',3);
 if(trek){trek=null;showHint('Expedition cancelled',2);return}
 if(CFG.mode!=='survival')return showHint('Enter Survival for expeditions',2);
 trek={started:simT,x:P.pos.x,y:P.pos.y,z:P.pos.z,key:slotID,stage:0};showHint('Expedition 1/3 • Travel 60 blocks from here',4)
}
function walkTrek(){
 const status=$('trekStats');status.hidden=true;
 if(!trek)return;
 if(slotID!==trek.key||CFG.mode!=='survival'||P.fly||ST==='dead'||ST==='title'){trek=null;return}
 if(ST!=='playing'||uiOpen)return;
 const d=Math.hypot(P.pos.x-trek.x,P.pos.z-trek.z);
 status.hidden=false;
 const angle=Math.atan2(trek.x-P.pos.x,P.pos.z-trek.z)+P.yaw;
 const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
 status.textContent=(trek.stage===0?'Travel '+Math.floor(d)+' / 60m':trek.stage===1?'Climb '+Math.max(0,Math.floor(P.pos.y-trek.y))+' / 5m':'Home '+arrow+' '+Math.ceil(d)+'m')+' · '+Math.floor(simT-trek.started)+'s';
 if(!trek.stage&&d>=60){trek.stage=1;showHint('2/3 • Climb 5 blocks above your starting height',5)}
 else if(trek.stage===1&&P.pos.y>=trek.y+5&&P.onGround){trek.stage=2;showHint('3/3 • Return to X '+Math.floor(trek.x)+' Z '+Math.floor(trek.z),6)}
 else if(trek.stage===2&&d<4){const seconds=Math.ceil(simT-trek.started),key=accountScope('trek.pb.'+slotID);let best=false;try{if(seconds<(Number(window.OrbitStorage.getItem(key))||Infinity)){best=true;window.OrbitStorage.setItem(key,String(seconds))}}catch{}trek=null;addXP(45);showHint((best?'Personal best':'Expedition complete')+' • '+seconds+'s • +45 XP',4)}
}
function markUpdate(action){
 const badge=$('navigatorBadge');
 if(ST!=='playing'||uiOpen){badge.hidden=true;return}
 const k=accountScope('nexus.marks.'+slotID+'.'+seedLo+'.'+seedHi);
 if(mapKey!==k){
  mapKey=k;markIndex=-1;marks=[];
  try{marks=JSON.parse(window.OrbitStorage.getItem(k)||'[]').filter(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)).slice(0,8)}catch{}
 }
 if(action==='save'){
  if(marks.length>=8)return showHint('8 markers full • Select with . then remove with ;',3);
  marks.push([P.pos.x,P.pos.y,P.pos.z].map(v=>Math.round(v*10)/10));markIndex=marks.length-1;
 }else if(action==='remove'){
  if(markIndex===-1)return showHint('Choose a marker with . first',2);
  marks.splice(markIndex,1);markIndex=-1;
 }else if(action==='next'){
  if(!marks.length)return showHint('Press comma to mark this spot',2);
  markIndex=markIndex+1>=marks.length?-1:markIndex+1
 }
 if(action==='save'||action==='remove'){
  try{window.OrbitStorage.setItem(k,JSON.stringify(marks));showHint(action==='save'?'Marker saved • . to cycle':'Marker removed',2)}catch{showHint('Storage unavailable • Session only',2)}
 }
 badge.hidden=markIndex<0;if(badge.hidden)return;
 const [x,y,z]=marks[markIndex],dx=x-P.pos.x,dz=z-P.pos.z,dy=Math.round(y-P.pos.y);
 const a=Math.atan2(dx,-dz)+P.yaw;
 const arrow='↑↗→↘↓↙←↖';
 badge.textContent='◆ '+(markIndex+1)+'/'+marks.length+'   '+(Math.hypot(dx,dz)<1?'HERE':arrow[((Math.round(a*4/Math.PI)%8)+8)%8]+' '+Math.round(Math.hypot(dx,dz))+'m')+'   '+(dy>0?'+'+dy:dy)+' Y';
}

function trailTick(){
 const step=trailStops[trailStep];
 const on=!racing&&terrainProfile===8&&CFG.mode==='survival'&&ST==='playing'&&!uiOpen&&!!step;
 if(trailGem)trailGem.visible=on;
 const badge=$('trailBadge');badge.hidden=!on;
 if(!on)return;
 if(!trailGem){
  trailGem=new THREE.Group();
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.33),new THREE.MeshBasicMaterial({color:0xffdb63}));
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.46,.028,5,12),new THREE.MeshBasicMaterial({color:0xfff6c0}));
  trailGem.add(gem,halo);scene.add(trailGem);
 }
 const [x,z,title]=step,dx=x+.5-P.pos.x,dz=z+.5-P.pos.z;
 const dist=Math.hypot(dx,dz,P.pos.y-66);
 trailGem.position.set(x+.5,67.4+.13*Math.sin(simT*3),z+.5);
 trailGem.rotation.y=simT*1.7;
 const line='◆ '+(trailStep+1)+'/5  '+title+' · '+Math.ceil(dist)+'m '+(Math.abs(dz)>1?(dz>0?'S':'N'):'')+(Math.abs(dx)>1?(dx>0?'E':'W'):'');
 if(line!==trailText){trailText=line;badge.textContent=line}
 if(dist<1.65){
  trailStep++;window.NexusAccount?.best("voxel_trail",trailStep);spawnBurst(x+.5,67.4,z+.5,[1,.76,.25],22,.9,2);
  addXP(10);
  if(trailStep===5){addItem(17,1,true);toast('Lantern trail complete • Diamond ore +1',{icon:17,gold:true})}
  else toast(title+' • +10 XP',{icon:13});
  saveGame(false);
 }
}

function forestTick(dt){
 if((groveClock+=dt)<2)return;
 groveClock=0;
 if(Math.sin(worldT*Math.PI*2)<0)return;
 for(const [k,t] of grove){
  const {x,y,z}=t;
  if(Math.abs(P.pos.x-x)>40||Math.abs(P.pos.z-z)>40||!chunks.has(ckey(x>>4,z>>4)))continue;
  if(!saplingName(peekBlock(x,y,z))){grove.delete(k);continue}
  if((t.age+=2)>=60){t.age=40;if(growTree(x,y,z))break}
 }
}
function initField(){
 workLight=new THREE.PointLight(0xffcd83,0,9,2);scene.add(workLight);
 outlineV=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0x85ffca,depthTest:false,transparent:true,opacity:.9}));
 outlineV.visible=false;outlineV.renderOrder=800;scene.add(outlineV);
}
const facePoint=h=>[h.x+h.nx,h.y+h.ny,h.z+h.nz];
function boundsV(end){
 const size=end.map((v,i)=>Math.abs(v-corner[i])+1);
 return {size,total:size[0]*size[1]*size[2],start:end.map((v,i)=>Math.min(v,corner[i]))};
}
function fillV(hit){
 if(!hit)return showHint('Point at a block face',2);
 const end=facePoint(hit),id=hotbar[sel],r=REG[id];
 if(!corner){corner=end;return showHint('First corner marked • V to fill • X to cancel',2)}
 if(!isPlaceable(id)||!isSolid(id)||r.fluid||r.doorPart||isFalling(id)||r.shape&&r.shape!=='cube'||/chest|barrel|furnace|smoker|shulker|_bed$/.test(r.mc||''))return showHint('Select a solid building cube',2);
 const {size,total,start}=boundsV(end);
 if(total>512||Math.max(...size)>32)return showHint('Limit: 512 cells, 32 per side',2);
 const placed=[];
 for(let i=0;i<size[0];i++)for(let j=0;j<size[1];j++)for(let k=0;k<size[2];k++){
  let x=start[0]+i,y=start[1]+j,z=start[2]+k;
  if(getBlock(x,y,z)===0&&!playerIntersectsBlock(x,y,z,id)&&setBlock(x,y,z,id))placed.push([x,y,z,id])
 }
 corner=null;
 if(placed.length){historyV.push(placed);if(historyV.length>12)historyV.shift();S.place(r.cls)}
 showHint(placed.length+' blocks placed • X to undo',2)
}
function undoV(){
 if(corner){corner=null;return showHint('Selection cleared',1)}
 let n=0;
 for(const [x,y,z,id] of historyV.pop()||[])if(getBlock(x,y,z)===id&&!stationData[[x,y,z].join()]&&setBlock(x,y,z,0))n++;
 showHint(n?'Removed '+n+' blocks':'No unchanged fill blocks to undo',2)
}
function fieldFrame(h){
 const held=hotbar[sel],creative=CFG.mode==='creative';
 workLight.position.copy(camera.position);
 workLight.intensity=!isSpectator()&&(creative||inv[held]>0)&&(held===22||held===13||/lantern$|torch$/.test(REG[held]?.mc||''))?1.45:0;
 if(!creative)corner=null;
 outlineV.visible=!!(h&&corner&&CFG.showHud!==false);
 let label='';
 if(h){
  const r=REG[h.id],tree=saplingName(h.id);
  label=(r?.name||'Block')+(tree?'  ·  Bone meal to grow':h.id===MC_IDS.ladder?'  ·  Jump to climb':creative&&!TOUCH?'  ·  V mark':CFG.mode==='survival'&&!TOUCH?'  ·  N tool':'');
  if(corner){
   const end=facePoint(h),{size,total}=boundsV(end);
   outlineV.position.set(...end.map((v,i)=>(v+corner[i]+1)/2));outlineV.scale.set(...size.map(n=>n+.01));
   const ok=total<=512&&Math.max(...size)<=32;
   outlineV.material.color.setHex(ok?0x85ffca:0xff786f);
   label=size.join(' × ')+'  ·  '+(ok?'V fill air':'Too large')+'  ·  X cancel';
  }
 }else if(corner)label='Aim at second face  ·  X cancel';
 if(label!==readout){readout=label;$('fieldLabel').textContent=label}
}

function tryPlace(){
 if(!activeInput())return;if(!canEdit()){if(!isSpectator())showHint("Adventure: building is disabled",2);return;}
 const eye=eyePos(),dir=lookDir(),target=raycastVoxel(eye,dir,CFG.mode==='creative'?5:4.5);
 const id=hotbar[sel];
 if(id===MC_IDS.firework_rocket&&P.glide){placeHeld=false;boostGlide();return;}
 if(animalInteract(eye,dir,id))return;
 if(target&&id===MC_IDS.bone_meal&&saplingName(target.id)){
  placeHeld=false;if(CFG.mode!=='creative'&&!inv[id])return;
  if(growTree(target.x,target.y,target.z)){if(CFG.mode!=='creative')takeItems([[id,1]]);S.place('grass')}
  else showHint('Needs soil, a clear trunk and room for leaves',2);return;
 }
 if(cropInteract(target,id))return;
 if(id===MC_IDS.ender_pearl&&(CFG.mode==='creative'||inv[id]>0)){
  placeHeld=false;const far=raycastVoxel(eye,dir,36);
  const tx=far?far.x+far.nx+.5:eye.x+dir.x*16,ty=far?far.y+far.ny+.05:Math.max(MIN_Y+2,safeSurface(eye.x+dir.x*16,eye.z+dir.z*16)),tz=far?far.z+far.nz+.5:eye.z+dir.z*16;
  if(insideWorld(tx,tz)){
   if(CFG.mode!=='creative')takeItems([[id,1]]);
   spawnBurst(P.pos.x,P.pos.y+1,P.pos.z,[.68,.24,.95],18,1.1,2);
   P.pos.set(tx,ty,tz);P.vel.set(0,0,0);P.fallDist=0;
   spawnBurst(tx,ty+1,tz,[.68,.24,.95],22,1.2,2.5);
   S.pop();if(CFG.mode==='survival')damage(3,false);
  }
  return;
 }
 if(REG[id]?.food&&CFG.mode!=='creative'){eatTerra();return;}
 if(REG[id]?.usable){if(CFG.mode!=='creative'&&!(inv[id]>0))return;if(REG[id].spawnEgg){const x=target?target.x+.5:P.pos.x+dir.x*3,z=target?target.z+.5:P.pos.z+dir.z*3;if(mcSpawn(REG[id].spawnEgg,x,z)&&CFG.mode!=='creative')takeItems([[id,1]]);return;}
  if(['bow','crossbow','trident','snowball','egg','wind_charge'].includes(REG[id].mc)){if(performance.now()<rangedCooldown)return;const n=REG[id].mc,ammo=MC_IDS.arrow;if(n==='bow'||n==='crossbow'){if(CFG.mode!=='creative'&&!inv[ammo]){showHint('You need arrows',2);return;}if(CFG.mode!=='creative')takeItems([[ammo,1]]);}else if(['snowball','egg','wind_charge'].includes(n)&&CFG.mode!=='creative')takeItems([[id,1]]);rangedStrike(eye,dir,n);if(n==='wind_charge'&&dir.y<-.35&&raycastVoxel(eye,dir,4)){P.vel.y=Math.max(P.vel.y,11);P.vel.x-=dir.x*4;P.vel.z-=dir.z*4;P.onGround=false;P.coyote=0;P.fallDist=0;spawnBurst(P.pos.x,P.pos.y+.2,P.pos.z,[.86,.95,1],14,1,2);}return;}
  if(REG[id].mc==='shield'){if(performance.now()>=rangedCooldown){rangedCooldown=performance.now()+1400;P.invuln=Math.max(P.invuln,.35);showHint('Shield raised',1);}return;}
  if(id===FLINT_STEEL){if(!igniteTNT(target))showHint('Aim at TNT to ignite',2);return;}
  const fluidHit=raycastVoxel(eye,dir,CFG.mode==='creative'?5:4.5,true);
  if(id===BUCKET){if(!fluidHit||!fluidKind(fluidHit.id)||fluidLevel(fluidHit.id)!==0){showHint('Aim at a water or lava source',2);return;}const filled=fluidKind(fluidHit.id)==='water'?WATER_BUCKET:LAVA_BUCKET;if(setBlock(fluidHit.x,fluidHit.y,fluidHit.z,0)){if(CFG.mode!=='creative'){takeItems([[id,1]]);addItem(filled,1,true);}hotbar[sel]=filled;updateHotbarDOM();S.splash();}return;}
  if(id!==WATER_BUCKET&&id!==LAVA_BUCKET)return;
  if(!target)return;const x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz,old=getBlock(x,y,z);if(old!==0&&!fluidKind(old)&&REG[old]?.kind!=='cross')return;const source=id===WATER_BUCKET?19:MC_IDS.lava;if(setBlock(x,y,z,source)){if(CFG.mode!=='creative'){takeItems([[id,1]]);addItem(BUCKET,1,true);hotbar[sel]=BUCKET;}updateHotbarDOM();S.splash();}return;
 }
 if(target&&!P.sneak&&interactStation(target))return;
 if(target&&terrainTool(target,id))return;
 if(target&&id===MC_IDS.redstone&&WIRE){let x=target.x+target.nx,y=target.y+target.ny,z=target.z+target.nz;if(!peekBlock(x,y,z)&&isSolid(peekBlock(x,y-1,z))&&(CFG.mode==='creative'||inv[id]>0)&&setBlock(x,y,z,WIRE)){if(CFG.mode!=='creative')takeItems([[id,1]]);S.place('stone');}return;}
 if(!isPlaceable(id)){S.deny();return;}
 if(CFG.mode!=='creative'&&(inv[id]||0)<=0){S.deny();showItemName('No '+REG[id].name+'!');return;}
 const o=eyePos(),d=lookDir();
 const hit=raycastVoxel(o,d,CFG.mode==='creative'?5:4.5);
 if(!hit||(hit.nx===0&&hit.ny===0&&hit.nz===0))return;
 let x=hit.x+hit.nx,y=hit.y+hit.ny,z=hit.z+hit.nz,placed=orientedPlacement(id,hit,o,d),merged=false;const st=placementStates.get(id);if(st?.kind==='slab'&&((hit.id===id&&hit.ny===1)||(hit.id===st.top&&hit.ny===-1))){x=hit.x;y=hit.y;z=hit.z;placed=st.double;merged=true;}
 if(y<(CFG.mode==='creative'?MIN_Y:MIN_Y+1)||y>=WH)return;
 const cur=getBlock(x,y,z);
 if(!merged&&!(cur===0||fluidKind(cur)||cur===23||cur===24||cur===25||REG[cur]?.kind==='cross'))return;
 if(id===22&&!isSolid(getBlock(x,y-1,z))){S.deny();return;}
 if((id===23||id===24||id===25)&&!(getBlock(x,y-1,z)===1||getBlock(x,y-1,z)===2)){S.deny();return;}
 if(id===21&&getBlock(x,y-1,z)!==5){S.deny();return;}
 if(playerIntersectsBlock(x,y,z,placed))return;
 const upper=REG[placed]?.doorPart==='lower'?doorPairs.get(placed):0;if(upper&&(y+1>=WH||getBlock(x,y+1,z)!==0||!isSolid(getBlock(x,y-1,z))||playerIntersectsBlock(x,y+1,z,upper))){showHint('Doors need two clear blocks and a solid floor',2);return;}
 if(setBlock(x,y,z,placed)){if(upper)setBlock(x,y+1,z,upper);
  if(CFG.mode!=='creative'){inv[id]--;if(inv[id]<=0){delete inv[id];hotbar[sel]=0;}updateHotbarDOM();}
  S.place(REG[id].cls);
  swingT=.28;
  spawnBurst(x+.5,y+.5,z+.5,tileAvg[REG[id].tiles[1]],6,.8,1);
  if(CFG.mode!=='creative')counters.placed++;if(CFG.mode==='survival'&&skillLevel('placed')&&counters.placed%10===0)addXP(skillLevel('placed'));if(id===22&&CFG.mode!=='creative')counters.torchPlaced++;
  bumpQuest();
 }
}
function breakBlock(hit){
 if(!canEdit())return;const id=hit.id,R=REG[id];
 const sk=stationKey(hit),st=stationData[sk];if(st&&CFG.mode!=='creative'){if(Object.values(st.items||{}).some(n=>n>0)||st.job){showHint('Empty this container before breaking it',2);return;}}
 delete stationData[sk];const pair=doorPairs.get(id),pairY=hit.y+(R.doorPart==='upper'?-1:1);if(pair&&peekBlock(hit.x,pairY,hit.z)===pair)setBlock(hit.x,pairY,hit.z,0);setBlock(hit.x,hit.y,hit.z,0);exhaust(.005);
 S.break(R.cls);
 spawnBurst(hit.x+.5,hit.y+.5,hit.z+.5,tileAvg[R.tiles[1]],22,.9,2.2);
 if(CFG.mode==='creative'){if(id===22||id===13||R.light)torchT=1;swingT=.28;return;}
 counters.mined++;
 if(id===7)counters.log++;
 
 
 if((id===8||R.mc?.endsWith('_leaves'))&&rnd()<.12){
  const bud=MC_IDS[(id===8?'oak':R.mc.slice(0,-7))+'_sapling'];if(bud)addItem(bud,1,true);
 }
 if(id===8||id===25){if(rnd()<.23)addItem(104,1);}if((id===25||R.mc==='tall_grass')&&rnd()<.18)addItem(MC_IDS.wheat_seeds,1,true);
 const tier=REG[hotbar[sel]]?.tier||0;
 const pick=inv[hotbar[sel]]>0?tier:0;const required=({3:1,4:1,14:1,15:2,16:3,17:3,27:1,28:1,12:1,6:1})[id]||({deepslate_coal_ore:1,deepslate_iron_ore:2,deepslate_gold_ore:3,deepslate_diamond_ore:3,deepslate:1,copper_ore:2,deepslate_copper_ore:2,lapis_ore:2,deepslate_lapis_ore:2,redstone_ore:3,deepslate_redstone_ore:3,emerald_ore:3,deepslate_emerald_ore:3,obsidian:4,crying_obsidian:4,ancient_debris:4})[R.mc]||0;const need=R.requiredTier??required;const harvestOK=!CFG.strictTools||!need||(REG[hotbar[sel]]?.tool==='stone'&&pick>=need);
 if(id===17&&harvestOK)counters.diamond++;if(id===3&&harvestOK)counters.stone++;
 if(harvestOK&&R.mc==='gravel'&&rnd()<.1)addItem(MC_IDS.flint,1,true);const drops=harvestOK?(R.doorPart==='upper'?[[R.baseState,1]]:R.drop||[[id,1]]):[];if(!harvestOK)showHint("Use a suitable pickaxe to collect this block",2);
 for(const [did,ch] of drops){if(ch>=1)addItem(did,Math.floor(ch));else if(rnd()<ch)addItem(did,1);}
 useTool();if(R.xp&&harvestOK)spawnOrb(hit.x+.5,hit.y+.6,hit.z+.5,R.xp);
 if(id===22||id===13)torchT=1;
 bumpQuest();
 swingT=.28;
}
function updateMining(dt){
 bonkCd=Math.max(0,bonkCd-dt);
 const show=activeInput()&&!isSpectator();
 let hit=null;
 if(show){
  const o=eyePos(),d=lookDir();
  hit=raycastVoxel(o,d,CFG.mode==='creative'?5:4.5);
 }
 fieldFrame(hit);if(hit){highlight.visible=true;const boxes=mcBoxes(REG[hit.id]?.shape);if(boxes&&boxes.length){let x0=1,y0=1,z0=1,x1=0,y1=0,z1=0;for(const b of boxes){x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);z0=Math.min(z0,b[2]);x1=Math.max(x1,b[3]);y1=Math.max(y1,b[4]);z1=Math.max(z1,b[5]);}highlight.scale.set(x1-x0,y1-y0,z1-z0);highlight.position.set(hit.x+(x0+x1)/2,hit.y+(y0+y1)/2,hit.z+(z0+z1)/2);}else{highlight.scale.set(1,1,1);highlight.position.set(hit.x+.5,hit.y+.5,hit.z+.5);}
  highlight.material.opacity=.48;}
 else highlight.visible=false;
 if(!canEdit()||!show||!miningHeld||!hit||bonkCd>0){
  mineProg=0;mineKey='';crackMesh.visible=false;$('mineWrap').classList.add('hidden');
  if(!miningHeld)swingHold=false;
  return;
 }
 const key=hit.x+','+hit.y+','+hit.z;
 if(key!==mineKey){mineKey=key;mineProg=0;}
 const R=REG[hit.id];
 if(R.hard===Infinity&&CFG.mode!=='creative'){crackMesh.visible=false;$('mineWrap').classList.add('hidden');return;}
 swingHold=true;
 if(CFG.mode==='creative'){
  crCreativeT-=dt;
  if(crCreativeT<=0){breakBlock(hit);crCreativeT=.2;mineKey='';}
  crackMesh.visible=false;$('mineWrap').classList.add('hidden');
  return;
 }
 const tool=REG[hotbar[sel]],has=(inv[hotbar[sel]]||0)>0;let power=has&&tool&&tool.tool&&(tool.tool===R.cls||(tool.tool==='grass'&&R.cls==='sand'))?tool.power:1;
 if(P.headWater)power*=.2;if(!P.onGround&&!P.inWater&&!P.climb)power*=.2;
 mineProg+=dt*power*(CFG.classicSurvival!==false?1:(1+skillLevel("mined")*.025))/Math.max(.01,R.hard*(CFG.classicSurvival!==false?(R.cls==='stone'&&!(has&&tool?.tool==='stone')?5:1.5):1));
 digT-=dt;
 if(digT<=0){S.dig(R.cls);digT=.22;}
 $('mineWrap').classList.remove('hidden');
 $('mineFill').style.width=Math.min(100,mineProg*100)+'%';
 crackMesh.visible=true;
 crackMesh.position.set(hit.x+.5,hit.y+.5,hit.z+.5);
 crackMat.map=crackTexs[clamp(Math.floor(mineProg*10),0,9)];
 if(mineProg>=1){breakBlock(hit);mineProg=0;mineKey='';crackMesh.visible=false;$('mineWrap').classList.add('hidden');}
}
// Expedition movement: collision height is authoritative for placement and movement.
function resetMovement(){P.height=1.8;P.eye=1.62;P.crawl=P.glide=P.climb=P.swimPose=false;P.boost=0;P.stroke=0;}
function hasGlider(){const id=MC_IDS.elytra;return !!id&&(armorSlots.chestplate===id||(hotbar[sel]===id&&(invulnerable()||inv[id]>0))||(P.glide&&(invulnerable()||inv[id]>0)));}
function contactNames(){const a=new Set();for(const y of [.12,.52,Math.min(P.height-.06,1.42)])for(const [dx,dz] of [[0,0],[.36,0],[-.36,0],[0,.36],[0,-.36]]){const id=getBlock(Math.floor(P.pos.x+dx),Math.floor(P.pos.y+y),Math.floor(P.pos.z+dz));const r=REG[id];if(r?.mc)a.add(r.mc);else if(r?.baseState&&REG[r.baseState]?.mc)a.add(REG[r.baseState].mc);}return a;}
function movementSurface(){const x=Math.floor(P.pos.x),y=Math.floor(P.pos.y-.07),z=Math.floor(P.pos.z);const id=getBlock(x,y,z);return REG[id]?.mc||'';}
function bubbleForce(){if(!P.inWater)return 0;const x=Math.floor(P.pos.x),z=Math.floor(P.pos.z),start=Math.floor(P.pos.y+.08);for(let y=start;y>=Math.max(MIN_Y,start-24);y--){const id=getBlock(x,y,z);if(fluidKind(id)==='water')continue;return id===MC_IDS.soul_sand?3.2:id===MC_IDS.magma_block?-3.2:0;}return 0;}
function boostGlide(){if(!P.glide||!hasGlider())return false;const id=MC_IDS.firework_rocket;if(P.boost>.25)return true;if(!invulnerable()&&!(inv[id]>0)){showHint('Hold or carry firework rockets to boost',1.5);return true;}if(!invulnerable())takeItems([[id,1]]);P.boost=1.6;const d=lookDir();P.vel.addScaledVector(d,7);spawnBurst(P.pos.x,P.pos.y+.6,P.pos.z,[1,.72,.32],12,.6,2);S.pop();return true;}
function groundUnder(){return aabbCollides(P.pos.x,P.pos.y-.055,P.pos.z,P.height);}
const FULL_BOX=[[0,0,0,1,1,1]];
function aabbCollides(px,py,pz,H=1.8){
 const half=.3,E=.001;
 const x0=Math.floor(px-half),x1=Math.floor(px+half-E),y0=Math.floor(py),y1=Math.floor(py+H-E),z0=Math.floor(pz-half),z1=Math.floor(pz+half-E);
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
  const id=getBlock(x,y,z);if(!isSolid(id))continue;const boxes=mcBoxes(REG[id]?.shape)||FULL_BOX;
  for(const b of boxes){if(px+half>x+b[0]+E&&px-half<x+b[3]-E&&py+H>y+b[1]+E&&py<y+b[4]-E&&pz+half>z+b[2]+E&&pz-half<z+b[5]-E)return true;}
 }
 return false;
}
function resolveAxis(axis,H=1.8){
 const half=.3,E=.001,pos=P.pos,vel=P.vel;
 const x0=Math.floor(pos.x-half),x1=Math.floor(pos.x+half-E),y0=Math.floor(pos.y),y1=Math.floor(pos.y+H-E),z0=Math.floor(pos.z-half),z1=Math.floor(pos.z+half-E);
 const k=axis===0?'x':axis===2?'z':'y',v=vel[k];if(!v)return;let bound=pos[k],hit=false;
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
  const id=getBlock(x,y,z);if(!isSolid(id))continue;const boxes=mcBoxes(REG[id]?.shape)||FULL_BOX;
  for(const b of boxes){let X=x+b[0],Y=y+b[1],Z=z+b[2],X1=x+b[3],Y1=y+b[4],Z1=z+b[5];
   if(pos.x+half<=X+E||pos.x-half>=X1-E||pos.y+H<=Y+E||pos.y>=Y1-E||pos.z+half<=Z+E||pos.z-half>=Z1-E)continue;
   let q=axis===0?(v>0?X-half-E:X1+half+E):axis===2?(v>0?Z-half-E:Z1+half+E):(v>0?Y-H-E:Y1+E);
   bound=v>0?Math.min(bound,q):Math.max(bound,q);hit=true;
  }
 }
 if(hit){pos[k]=bound;vel[k]=0;if(axis===1){if(v<0)P.onGround=true;}else P.hitWall=true;}
}
function stepPhysics(dt){
 P.hitWall=false;
 if(isSpectator()){P.pos.addScaledVector(P.vel,dt);P.onGround=false;return;}
 const H=P.height,oldX=P.pos.x,oldY=P.pos.y,oldZ=P.pos.z,wasG=P.onGround,vx=P.vel.x,vz=P.vel.z;
 P.pos.x+=P.vel.x*dt;resolveAxis(0,H);
 if((P.sneak||P.crawl)&&wasG&&!P.fly&&!P.inWater&&!groundUnder()){P.pos.x=oldX;P.vel.x=0;}
 P.pos.z+=P.vel.z*dt;resolveAxis(2,H);
 if((P.sneak||P.crawl)&&wasG&&!P.fly&&!P.inWater&&!groundUnder()){P.pos.z=oldZ;P.vel.z=0;}
 if(P.hitWall&&wasG&&!P.fly&&!P.inWater&&!P.crawl&&(vx||vz)){
  const tx=oldX+vx*dt,tz=oldZ+vz*dt;
  if(!aabbCollides(oldX,oldY+0.55,oldZ,H)&&!aabbCollides(tx,oldY+0.55,tz,H)){
   P.pos.set(tx,oldY+0.55,tz);P.vel.x=vx;P.vel.z=vz;P.vel.y=-0.6;P.hitWall=false;
  }
 }
 P.onGround=false;
 P.pos.y+=P.vel.y*dt;resolveAxis(1,H);if(!P.fly&&!P.onGround&&P.vel.y<=0&&aabbCollides(P.pos.x,P.pos.y-.025,P.pos.z,H)){P.onGround=true;P.vel.y=0;}
}
let relay=null,beam=null
function stopRelay(){
 relay=null
 if(beam)beam.visible=false
 $('relayHUD').hidden=true
 $('relayStart').textContent='Start beacon run'
}
function startRelay(){
 if(relay){stopRelay();return}
 let {x,z}=P.pos,sx=x>0?-1:1,sz=z>0?-1:1
 let route=[[0,32],[36,56],[70,31],[48,2],[0,0]].map(([a,b])=>[x+a*sx,z+b*sz])
 if(!route.every(([a,b])=>insideWorld(a,b))){$('travelMessage').textContent='Move farther from the border.';return}
 if(!beam){
 beam=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,80,12),new THREE.MeshBasicMaterial({color:0x68ffdc,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide}))
 scene.add(beam)
 }
 relay={route,n:0,t:0,key:'orbit.relay.'+seedStr+'.'+CFG.mode+'.'+Math.floor(x)+'.'+Math.floor(z)}
 $('relayStart').textContent='End beacon run'
 closePanel()
 relayTick(0)
}
function relayTick(dt){
 if(!relay)return
 let r=relay;r.t+=dt
 let [x,z]=r.route[r.n],dx=x-P.pos.x,dz=z-P.pos.z,d=Math.hypot(dx,dz)
 if(d<4){
  if(++r.n===5){
   let best=r.t
   try{best=Math.min(Number(window.OrbitStorage.getItem(r.key))||Infinity,r.t);window.OrbitStorage.setItem(r.key,String(best))}catch{}
   showHint('Run complete · '+r.t.toFixed(1)+'s · Best here '+best.toFixed(1)+'s',6)
   stopRelay();return
  }
  showHint('Beacon '+r.n+' reached!',1.4);relayTick(0);return
 }
 if(!beam.visible||beam.position.x!==x||beam.position.z!==z){
  beam.visible=true;beam.position.set(x,columnInfo(x,z).h+24,z)
 }
 let yaw=Math.atan2(dx,-dz)+P.yaw
 $('relayHUD').hidden=false
 $('relayArrow').style.transform='rotate('+yaw+'rad)'
 $('relayInfo').textContent='Beacon '+(r.n+1)+'/5 · '+Math.ceil(d)+' m · '+r.t.toFixed(1)+'s'
}

function updatePlayer(dt){
 const input=activeInput();if(isSpectator())P.fly=true;
 let ix=0,iz=0;
 if(input){
  const m=CFG.moveLayout==='zqsd'?['KeyZ','KeyQ','KeyS','KeyD']:CFG.moveLayout==='ijkl'?['KeyI','KeyJ','KeyK','KeyL']:['KeyW','KeyA','KeyS','KeyD'];
  ix=(keys[m[3]]||keys.ArrowRight?1:0)-(keys[m[1]]||keys.ArrowLeft?1:0)+joyX;
  iz=(keys[m[0]]||keys.ArrowUp?1:0)-(keys[m[2]]||keys.ArrowDown?1:0)-joyY;
 }
 const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len;}
 const wasWater=P.inWater,water=samplePlayerWater();P.inWater=water.body;P.headWater=water.head;
 const descend=input&&!!(keys.KeyC||(CFG.javaControls&&(keys.ShiftLeft||keys.ShiftRight))||tDownHeld);
 const wantSneak=descend&&!P.fly&&!P.inWater;
 const crawlKey=input&&(keys.KeyP||keys.KeyC&&keys.AltLeft||tCrawlHeld);
 if(P.fly||P.inWater||P.onGround||!hasGlider()){P.glide=false;P.boost=0;}
 P.crawl=!P.fly&&!P.glide&&!P.inWater&&(!!crawlKey||(P.height<1.5&&aabbCollides(P.pos.x,P.pos.y,P.pos.z,1.5)));
 P.sneak=!P.fly&&!P.glide&&!P.crawl&&!P.inWater&&(wantSneak||aabbCollides(P.pos.x,P.pos.y,P.pos.z,1.8));
 P.height=P.glide||P.crawl?.6:P.sneak?1.5:1.8;
 if(iz<=.4||P.sneak)sprintLatch=false;P.sprint=input&&(sprintLatch||(CFG.javaControls?(keys.ControlLeft||keys.ControlRight):(keys.ShiftLeft||keys.ShiftRight))||joyMag>.92)&&iz>.4&&!P.sneak&&!P.crawl&&(invulnerable()||CFG.classicSurvival===false||!CFG.needs||terra.food>30);
 P.swimPose=P.inWater&&!P.fly&&P.sprint&&P.headWater;
 if(P.swimPose)P.height=.6;
 else if(P.inWater&&!P.fly&&aabbCollides(P.pos.x,P.pos.y,P.pos.z,1.8))P.height=.6;
 const contacts=P.fly?new Set():contactNames(),surface=movementSurface();
 P.climb=!P.fly&&!P.inWater&&!P.glide&&[...contacts].some(n=>/^(ladder|vine|weeping_vines(?:_plant)?|twisting_vines(?:_plant)?|cave_vines(?:_plant)?|scaffolding)$/.test(n));
 const web=contacts.has('cobweb'),sticky=surface==='honey_block',slow=surface==='soul_sand'||surface==='mud',ice=/^(ice|packed_ice|blue_ice|frosted_ice)$/.test(surface);
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
 let wx=fx*iz+rx*ix,wz=fz*iz+rz*ix;
 const feet=getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y+.3),Math.floor(P.pos.z));
 const eyeB=getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y+P.eye),Math.floor(P.pos.z));
 if(fluidAtPoint(P.pos.x,P.pos.y+.15,P.pos.z)==='lava'||fluidAtPoint(P.pos.x,P.pos.y+P.eye,P.pos.z)==='lava')damage(4,false);const underB=peekBlock(Math.floor(P.pos.x),Math.floor(P.pos.y-.1),Math.floor(P.pos.z)),underMc=REG[underB]?.mc,feetMc=REG[feet]?.mc;if(feet===21||underB===21||(underMc==='magma_block'&&!P.sneak)||feetMc==='campfire'||feetMc==='soul_campfire')damage(1,true);
 if(P.inWater&&!wasWater&&P.vel.y<-4){S.splash();if(CFG.part)spawnBurst(P.pos.x,P.pos.y+.6,P.pos.z,[.5,.7,1],16,.7,3);P.vel.y=Math.max(P.vel.y,-3.2);}
 if(P.inWater){P.fallDist=0;P.jumpBuf=0;P.coyote=0;}
 let speed=isSpectator()?(P.sprint?70:22)*spectatorSpeed:P.fly?(P.sprint?16:9):P.crawl?1.1:P.sneak?(CFG.classicSurvival!==false?1.295:1.8):P.sprint?(CFG.classicSurvival!==false?5.612:6.4):4.317;
 if(P.inWater&&!P.fly){speed=P.sprint?4.6:2.9;if(P.sprint&&P.headWater){const horizontal=Math.cos(P.pitch);wx=fx*iz*horizontal+rx*ix;wz=fz*iz*horizontal+rz*ix;}}if(P.inWater&&cmdEffects.dolphins_grace)speed*=1.65+.15*cmdEffects.dolphins_grace.amp;if(cmdEffects.speed)speed*=1+.2*(1+cmdEffects.speed.amp);if(cmdEffects.slowness)speed*=Math.max(.15,1-.15*(1+cmdEffects.slowness.amp));if(cmdEffects.freezing&&!invulnerable())speed*=.65;
 if(CFG.needs&&CFG.mode!=='creative'&&terra.energy<12&&P.sprint)speed*=.7;
 if(!P.fly&&!P.inWater){if(sticky)speed*=.45;else if(slow)speed*=.58;if(web)speed*=.25;if(P.onGround&&ice&&!P.crawl)speed*=surface==='blue_ice'?1.22:1.09;}
 const acc=P.fly?8:P.inWater?7:P.onGround?(ice?(len>.1?5:1.15):12):5.5;
 if(!P.glide){P.vel.x+=(wx*speed-P.vel.x)*Math.min(1,dt*acc);P.vel.z+=(wz*speed-P.vel.z)*Math.min(1,dt*acc);}
 const space=input&&(!!keys.Space||tJumpHeld||tUpHeld);
 if(P.fly){
  const vy=((space?1:0)-(descend?1:0))*(P.sprint?14:8);
  P.vel.y+=(vy-P.vel.y)*Math.min(1,dt*8);
  P.fallDist=0;
 }else if(P.inWater){
  // Swim up/down on demand; sprint + forward follows the camera pitch.
  let targetY=space&&!descend?3.8:descend&&!space?-3.4:space&&descend?0:P.sprint&&P.headWater&&iz>.1?Math.sin(P.pitch)*4.6:-.45;
  // Float at the surface instead of repeatedly launching out of the water.
  if(space&&!descend&&!P.headWater){
   const x=Math.floor(P.pos.x),z=Math.floor(P.pos.z);let y=Math.floor(P.pos.y+.08);
   if(fluidKind(getBlock(x,y,z))!=='water')y=Math.floor(P.pos.y+.85);
   if(fluidKind(getBlock(x,y,z))==='water'){
    while(y<WH-1&&fluidKind(getBlock(x,y+1,z))==='water'&&y<P.pos.y+3)y++;
    const surface=y+Math.max(.2,.9-fluidLevel(getBlock(x,y,z))*.095);
    targetY=clamp((surface-.62-P.pos.y)*6,-1,3.8);
   }
   // A short boost against a bank permits exiting onto full-height blocks.
   if(P.hitWall&&len>.1)targetY=5.5;
  }
  const bubble=bubbleForce();if(bubble&&!space&&!descend)targetY=bubble;
  P.vel.y+=(targetY-P.vel.y)*Math.min(1,dt*8);
  P.fallDist=0;
 }else{
  if(!cmdEffects.levitation||P.glide)P.vel.y=Math.max(-50,P.vel.y-24*dt);
  if(hasGlider()&&!P.onGround&&!P.crawl&&P.vel.y<-1.5&&space&&!P.glide){P.glide=true;P.height=.6;P.boost=0;P.jumpBuf=0;showHint('Gliding · look to steer · right-click rockets',2);}
  if(P.glide){const d=lookDir(),hs=Math.hypot(P.vel.x,P.vel.z),power=P.boost>0?24:clamp(10-d.y*12+hs*.24,6,22);P.boost=Math.max(0,P.boost-dt);const g=clamp(dt*2.8,0,1);P.vel.x=lerp(P.vel.x,d.x*power,g);P.vel.z=lerp(P.vel.z,d.z*power,g);P.vel.y=lerp(P.vel.y,P.boost>0?d.y*18:clamp(d.y*power*.65-1.6,-14,hs>9?3:-.5),Math.min(1,dt*8));P.fallDist=Math.min(P.fallDist,2);}
  if(web&&!P.glide){P.vel.y=Math.max(-.7,P.vel.y);P.fallDist=0;}
  if(!P.crawl&&!P.glide&&!P.climb&&P.jumpBuf>0&&(P.onGround||P.coyote>0)){
   P.vel.y=((CFG.classicSurvival!==false?8.0:8.4)+(cmdEffects.jump_boost?1.5*(1+cmdEffects.jump_boost.amp):0))*(sticky?.5:1);P.onGround=false;P.coyote=0;P.jumpBuf=0;exhaust(P.sprint?.2:.05);S.jump();
  }
 }
 if(P.climb){P.vel.y=space||iz>.1&&!descend?3.6:descend?0:iz<-.1?-2:Math.max(-1.8,P.vel.y);P.fallDist=0;P.jumpBuf=0;}
 if(!P.fly&&!P.inWater&&!P.climb&&!P.glide&&contacts.has('honey_block')&&!P.onGround&&P.vel.y<-.8){P.vel.y=-.8;P.fallDist=0;}
 if(!P.fly&&!P.glide&&!P.inWater&&!P.climb){if(cmdEffects.slow_falling&&P.vel.y<0){P.vel.y=Math.max(P.vel.y,-2);P.fallDist=0;}if(cmdEffects.levitation){P.vel.y=lerp(P.vel.y,1.5*(1+cmdEffects.levitation.amp),Math.min(1,dt*5));P.fallDist=0;}}
 const prevG=P.onGround,preMoveWater=P.inWater,entryVelocity=P.vel.y,entrySpeed=Math.hypot(P.vel.x,P.vel.z);
 const steps=Math.max(1,Math.ceil(dt/.017)),h=dt/steps;
 let collided=false;for(let s=0;s<steps;s++){stepPhysics(h);collided||=P.hitWall;}P.hitWall=collided;
 P.pos.x=clamp(P.pos.x,-WORLD_BORDER+.5,WORLD_BORDER-.5);P.pos.z=clamp(P.pos.z,-WORLD_BORDER+.5,WORLD_BORDER-.5);if(P.fly)P.pos.y=clamp(P.pos.y,isSpectator()?MIN_Y-32:MIN_Y+1,WH+128);
 if(P.glide&&(P.onGround||P.hitWall)){if(P.hitWall&&entrySpeed>12)damage(2,false);P.glide=false;P.boost=0;}
 P.eye=Math.min(P.eye,P.height-.08);const afterWater=samplePlayerWater();P.inWater=afterWater.body;P.headWater=afterWater.head;
 if(P.inWater){P.fallDist=0;P.jumpBuf=0;P.coyote=0;if(!preMoveWater&&entryVelocity<-4){S.splash();if(CFG.part)spawnBurst(P.pos.x,P.pos.y+.6,P.pos.z,[.5,.7,1],16,.7,3);P.vel.y=Math.max(P.vel.y,-3.2);}}
 else if(P.onGround)P.coyote=.1;else P.coyote-=dt;
 if(P.inWater){P.glide=false;P.boost=0;}
 if(preMoveWater!==P.inWater||wasWater!==P.inWater)syncWaterTouch();
 P.jumpBuf-=dt;
 if(!P.onGround&&P.vel.y<0&&!P.fly&&!P.inWater)P.fallDist+=-P.vel.y*dt;
 if(P.onGround&&!prevG){
  if(P.fallDist>1&&!P.inWater&&getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y-.08),Math.floor(P.pos.z))===MC_IDS.slime_block){
   if(!P.sneak){P.vel.y=Math.min(23,Math.sqrt(40*P.fallDist)*.86);P.onGround=false;spawnBurst(P.pos.x,P.pos.y+.1,P.pos.z,[.42,1,.44],12,.85,1)}
  }else if(P.fallDist>3.2&&!P.inWater&&CFG.mode!=='creative')damage(Math.floor(P.fallDist-3),false);
  else if(P.fallDist>1.1){S.land();spawnBurst(P.pos.x,P.pos.y+.1,P.pos.z,[.6,.55,.45],8,.7,1);}
  P.fallDist=0;
 }
 if(P.onGround&&CFG.autojump&&P.hitWall&&!P.fly&&!P.inWater&&!P.crawl&&!P.sneak&&len>.1){
  const wl=Math.hypot(wx,wz)||1,ax=Math.floor(P.pos.x+wx/wl*.7),az=Math.floor(P.pos.z+wz/wl*.7),fy=Math.floor(P.pos.y+.01);
  if(isSolid(getBlock(ax,fy,az))&&!isSolid(getBlock(ax,fy+1,az))&&!isSolid(getBlock(ax,fy+2,az))&&!isSolid(getBlock(Math.floor(P.pos.x),fy+2,Math.floor(P.pos.z))))P.vel.y=8.4;
 }
 if(!isSpectator()&&P.pos.y<MIN_Y-8){damage(4,false);P.pos.y=Math.max(P.pos.y,MIN_Y-8);}
 // air / regen
 P.headWater=samplePlayerWater().head;
 if(P.headWater&&!invulnerable()&&!cmdEffects.water_breathing){
  P.air=Math.max(0,P.air-dt*(CFG.classicSurvival!==false?2/3:.9));
  if(P.air<=0){P.drownT+=dt;if(P.drownT>1.2){P.drownT=0;damage(2,false);}}
 }else{P.air=Math.min(10,P.air+dt*3);P.drownT=0;}
 P.invuln=Math.max(0,P.invuln-dt);P.sinceDmg+=dt;
 if(P.hp<20&&P.hp>0&&(CFG.difficulty==='peaceful'||P.sinceDmg>7&&(!CFG.needs||(CFG.classicSurvival!==false?terra.food>=90:terra.food>30&&terra.water>25)))){P.regenT+=dt;if(P.regenT>2.2){P.regenT=0;P.hp++;exhaust(6);updateHearts();}}
 // counters
 if(!invulnerable()&&P.pos.y<=10&&counters.deep===0){counters.deep=1;bumpQuest();}
 if(!invulnerable()&&P.pos.y>=(terrainProfile>=7?97:48)&&counters.sky===0){counters.sky=1;bumpQuest();}
 // bob & steps
 const hs=Math.hypot(P.vel.x,P.vel.z);
 if(P.onGround&&!P.inWater&&hs>.5){P.bobT+=dt*hs*1.7;P.bobAmt=lerp(P.bobAmt,1,dt*6);P.stride+=hs*dt;
  if(P.stride>2.3){P.stride=0;const b=getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y-.01),Math.floor(P.pos.z));
   if(REG[b])S.step(REG[b].cls);}}
 else P.bobAmt=lerp(P.bobAmt,0,dt*6);
  P.eye=Math.min(P.height-.08,lerp(P.eye,P.height<1?.43:P.sneak?1.27:1.62,Math.min(1,dt*10)));P.headWater=samplePlayerWater().head;
 P.stroke+=dt*(P.swimPose?8:P.crawl?5:P.climb?6:2);
 if(CFG.part&&P.headWater&&P.swimPose&&rnd()<dt*7)spawnBurst(P.pos.x,P.pos.y+.3,P.pos.z,[.49,.78,.97],1,.25,.4);
 const status=$('moveStatus');if(status){const mode=P.glide?'GLIDING':P.fly?'FLYING':P.swimPose?'SPRINT SWIM':P.inWater?'SWIMMING':P.climb?'CLIMBING':P.crawl?'CRAWLING':P.sneak?'SNEAKING':P.sprint?'SPRINTING':P.onGround?'WALKING':'AIRBORNE';const label=mode+(P.boost>0?' · BOOST':'')+(ice?' · ICE':sticky?' · HONEY':web?' · WEB':'')+' · '+hs.toFixed(1)+' m/s';if(status.textContent!==label)status.textContent=label;}
 // place repeat
 if(placeHeld&&input){placeT-=dt;if(placeT<=0){tryPlace();placeT=.25;}}
 // sprint dust
 if(P.sprint&&P.onGround&&!P.inWater&&hs>4.2&&CFG.part&&rnd()<dt*16){spawnBurst(P.pos.x,P.pos.y+.08,P.pos.z,[.65,.62,.55],1,.25,.6);}
 // fov (Z zoom or sprint/fly boost)
 const tf=zoomActive()?22:(CFG.fov+(P.sprint&&hs>4?10:0)+(P.fly?5:0));
 if(Math.abs(camera.fov-tf)>.05){camera.fov=lerp(camera.fov,tf,Math.min(1,dt*(zoomActive()?16:8)));camera.updateProjectionMatrix();layoutHand();}
}
let tJumpHeld=false,tUpHeld=false,tDownHeld=false,tCrawlHeld=false;

/* ============================== HAND ============================== */
let handContent=null,handMats={};
function buildHand(){
 while(handGroup.children.length){const c=handGroup.children.pop();if(c.geometry&&!critGeos._hand)c.geometry.dispose();if(c.material&&!Object.values(handMats).includes(c.material))c.material.dispose();}
 const id=hotbar[sel];
 if(!handMats.o){
  handMats.o=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,depthTest:true});
  handMats.e=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,alphaTest:.4,depthTest:true});
  const skin=(base)=>{const c=cnv(8,8),x=c.getContext('2d'),r=mulberry(base[0]*57);for(let i=0;i<64;i++){let d=(r()-.5)*16;px(x,i%8,i>>3,...base.map(v=>Math.round(v+d)));}const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;return t;};handMats.arm=new THREE.MeshLambertMaterial({map:skin([194,145,111]),depthTest:true});handMats.sleeve=new THREE.MeshLambertMaterial({map:skin([44,135,139]),depthTest:true});
 }
 const R=REG[id];
 const owned=id!==0&&(CFG.mode==='creative'||(inv[id]||0)>0);
 if(R&&owned&&!R.item&&R.kind!=='cross'&&R.kind!=='torch'){
  const T=mkT();
  for(let fi=0;fi<6;fi++){const f=FACES[fi];
   const tile=faceTile(R,fi);
   emitFace(T,-.5,-.5,-.5,f,tile,[f.s,f.s,f.s,f.s],false);}
  const g=makeGeo(T);
  const m=new THREE.Mesh(g,(id===13)?handMats.e:handMats.o);
  m.scale.set(.28,.28,.28);m.rotation.y=Math.PI/4;m.renderOrder=999;
  handGroup.add(m);handContent=m;
 }else if(R&&owned&&(R.item||R.kind==='cross'||R.kind==='torch')){
  if(!itemTexCache[id]){const im=new Image();im.src=iconURL(id);
   const tx=new THREE.Texture(im);im.onload=()=>{tx.needsUpdate=true;};if(im.complete)tx.needsUpdate=true;
   tx.magFilter=THREE.NearestFilter;itemTexCache[id]=tx;}
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.32,.32),
   new THREE.MeshBasicMaterial({map:itemTexCache[id],transparent:true,alphaTest:.1,depthTest:true,side:THREE.DoubleSide}));
  m.rotation.set(.12,-.72,.22);m.renderOrder=999;handGroup.add(m);handContent=m;
 }else{
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.155,.165,.235),handMats.arm);
  arm.renderOrder=999;arm.position.z=-.055;handGroup.add(arm);
  const sl=new THREE.Mesh(new THREE.BoxGeometry(.169,.174,.31),handMats.sleeve);
  sl.renderOrder=999;sl.position.z=.21;handGroup.add(sl);
  handContent=arm;
 }
}
function updateHand(dt){
 handGroup.visible=(ST==='playing'&&!isSpectator()&&CFG.heldItem&&camMode===0&&!zoomActive());
 if(!handGroup.visible)return;
 if(!CFG.showHand||matchMedia('(prefers-reduced-motion: reduce)').matches){handGroup.scale.setScalar(Math.min(1,camera.aspect/.95));handGroup.position.set(handBaseX,-.57,-.95);handGroup.rotation.set(.12,-.4,0);return;}
 if(swingHold&&swingT<=0)swingT=.28;
 swingT=Math.max(0,swingT-dt);
 const sw=swingT>0?Math.sin((1-swingT/.28)*Math.PI):0;
 lookDX*=Math.pow(.001,dt);lookDY*=Math.pow(.001,dt);
 const swayX=clamp(-lookDX*.0005,-.06,.06),swayY=clamp(lookDY*.0005,-.06,.06);
 const bob=CFG.bob?Math.sin(P.bobT*2)*.04*P.bobAmt:0,bob2=CFG.bob?Math.cos(P.bobT)*.03*P.bobAmt:0;
 const aspectScale=Math.min(1,camera.aspect/.95);handGroup.scale.setScalar(aspectScale);handGroup.position.set(handBaseX+swayX+bob2,-.57+swayY+bob-sw*.12,-.95-sw*.16);
 handGroup.rotation.set((hotbar[sel]?.12:.56)-sw*1.05,hotbar[sel]?-.4:.52,sw*.25);
}

/* ============================== UI ============================== */
let currentPanel=null,panelFocus=null;
const ui={};
function buildUI(){
 ui.hotbar=$('hotbar');ui.hearts=$('hearts');ui.bubbles=$('bubbles');ui.hunger=$('hunger');
 for(let i=0;i<9;i++){
  const s=document.createElement('div');s.className='slot';s.dataset.i=i;
  s.innerHTML='<span class="key">'+(i+1)+'</span><img alt=""><span class="cnt"></span>';
  s.addEventListener('pointerdown',e=>{e.stopPropagation();selectSlot(i);S.click();});
  ui.hotbar.appendChild(s);
 }
 for(let i=0;i<10;i++){const h=document.createElement('img');h.alt='';h.src=heartImg.full;ui.hearts.appendChild(h);
  const b=document.createElement('img');b.alt='';b.src=bubbleImg.full;ui.bubbles.appendChild(b);const f=document.createElement('img');f.alt='';f.src=hungerImg.full;ui.hunger.appendChild(f);}
 $('splash').textContent=choice(SPLASHES);
 updateHotbarDOM();updateHearts();updateAir();updateXPDOM();updateTracker();
}
function updateHotbarDOM(){
 const slots=ui.hotbar.children;
 for(let i=0;i<9;i++){
  const id=hotbar[i],s=slots[i],R=REG[id];
  s.querySelector('img').src=iconURL(id);
  const n=id===0?0:(CFG.mode==='creative'?1:(inv[id]||0));
  s.querySelector('.cnt').textContent=n>1?n:'';const wear=R?.durability&&toolWear[id]>0&&n>0?Math.max(0,1-toolWear[id]/R.durability):null;s.style.setProperty('--durability',wear===null?'0%':Math.round(wear*100)+'%');s.style.setProperty('--wear-color',wear===null?'transparent':`hsl(${Math.round(wear*115)} 90% 48%)`);s.classList.toggle('worn',wear!==null);
  s.classList.toggle('zero',n<=0);
  s.classList.toggle('sel',i===sel);
  s.title=R?R.name+((R.tool||R.weapon)&&toolWear[id]?' · Uses: '+toolWear[id]:''):'';
 }
 if(handGroup)buildHand();
}
function pulseSlot(i){if(i<0)return;const s=ui.hotbar.children[i];s.classList.remove('pulse');void s.offsetWidth;s.classList.add('pulse');}
let itemNameT=null;
function showItemName(t){
 const el=$('itemName');el.textContent=t;el.style.opacity=1;
 clearTimeout(itemNameT);itemNameT=setTimeout(()=>{el.style.opacity=0;},1400);
}
function selectSlot(i){sel=(i+9)%9;updateHotbarDOM();showItemName(REG[hotbar[sel]].name);if(uiOpen&&currentPanel==='inv')$('invSlotN').textContent=sel+1;}
let lastHp=-1,lastAir=-1,lastXp=-1,lastFood=-1;
function updateHunger(){updateArmor();
 if(!ui.hunger)return;const show=!invulnerable();ui.hunger.style.display=show?'flex':'none';
 const points=CFG.needs?Math.max(0,Math.min(20,Math.ceil(terra.food/5))):20;
 if(points===lastFood)return;lastFood=points;ui.hunger.setAttribute('aria-valuenow',String(points));ui.hunger.title='Hunger: '+points+'/20';
 for(let i=0;i<10;i++){const n=points-i*2;ui.hunger.children[i].src=n>=2?hungerImg.full:n===1?hungerImg.half:hungerImg.empty;}
}
function updateHearts(){
 ui.hearts.style.display=invulnerable()?'none':'flex';if(P.hp===lastHp)return;lastHp=P.hp;
 const imgs=ui.hearts.children;
 const hp=Math.ceil(P.hp);for(let i=0;i<10;i++)imgs[i].src=hp>=i*2+2?heartImg.full:(hp===i*2+1?heartImg.half:heartImg.empty);
 ui.hearts.style.display=invulnerable()?'none':'flex';
}
function updateAir(){
 updateHunger();
 const a=Math.ceil(P.air);
 const show=(P.headWater||P.air<10)&&!invulnerable();
 ui.bubbles.style.display=show?'flex':'none';
 if(a===lastAir)return;lastAir=a;
 const imgs=ui.bubbles.children;
 for(let i=0;i<10;i++)imgs[i].src=a>=i+1?bubbleImg.full:bubbleImg.empty;
}
function updateXPDOM(){
 $('xpFill').style.width=((P.xp%60)/60*100)+'%';
 $('xpLvl').textContent=P.level;
}
function toast(msg,o){const live=$('gameAnnouncements');if(live)live.textContent=String(msg);
 o=o||{};
 $('gameAnnouncements').textContent=String(msg);const wrap=$('toasts');
 while(wrap.children.length>=1)wrap.removeChild(wrap.firstChild);
 const t=document.createElement('div');t.className='toast'+(o.gold?' gold':'');
 if(o.icon)t.innerHTML='<img src="'+iconURL(o.icon)+'" alt="">';
 const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
 wrap.appendChild(t);
 setTimeout(()=>{t.classList.add('out');setTimeout(()=>{if(t.parentNode)t.parentNode.removeChild(t);},320);},o.dur||3400);
}
let hintTimer=null;
function showHint(msg,secs){
 const h=$('hint');h.textContent=msg;h.classList.remove('hidden');
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>h.classList.add('hidden'),(secs||6)*1000);
}
function bump(k,n){counters[k]=(counters[k]||0)+n;bumpQuest();}
function bumpQuest(){questT=Math.min(questT,.2);}
function checkQuests(){
 let changed=false;
 for(const q of QUESTS){
  if(qDone.has(q.k))continue;
  if(qCounter(q,counters)>=q.n){
   qDone.add(q.k);changed=true;
   if(CFG.classicSurvival===false)for(const [id,n] of q.rew)addItem(id,n,true);
   addXP(q.xp);
   S.quest();
   toast('Advancement: '+q.t,{icon:q.icon,gold:true,dur:4200});
  }
 }
 if(changed){
  updateTracker();updateHotbarDOM();
  if(currentPanel==='quests')renderQuests();
  if(qDone.size===QUESTS.length){toast('🏆 All advancements complete! You mastered this world!',{gold:true,dur:6000});fireworks();S.level();}
 }
}
function updateTracker(){
 if(invulnerable()){$('trackerTitle').textContent='Creative exploration';$('trackerFill').style.width='0%';$('trackerCount').textContent='Open inventory for the full block palette.';return;}const q=['log','crafts','torchPlaced','stone'].map(k=>QUESTS.find(q=>q.k===k&&!qDone.has(q.k))).find(Boolean)||QUESTS.find(q=>!qDone.has(q.k));
 if(!q){$('trackerTitle').textContent='ALL ADVANCEMENTS DONE!';$('trackerFill').style.width='100%';$('trackerCount').textContent='🏆 World mastered';return;}
 const v=Math.min(q.n,qCounter(q,counters));
 $('trackerTitle').textContent=q.t;
 $('trackerFill').style.width=(v/q.n*100)+'%';
 $('trackerCount').textContent=q.d+' — '+v+' / '+q.n;
}
let craftSize=2,craftCells=Array(4).fill(0),craftSelected=0,craftGridMode=true;
function renderCraftGrid(){const root=$('gridCraft');if(!root)return;root.replaceChildren();const size=nearTable()||CFG.mode==='creative'?3:2;if(craftSize!==size){craftSize=size;craftCells=Array(size*size).fill(0);}const make=(tag,txt,cl)=>{let e=document.createElement(tag);e.textContent=txt||'';if(cl)e.className=cl;return e;};const header=make('div','','gridcrafthead');header.append(make('strong',size+' × '+size+' Crafting'));const switcher=make('button',craftGridMode?'Use recipe list':'Use crafting grid','mcbtn');switcher.onclick=()=>{craftGridMode=!craftGridMode;renderInventory();};header.append(switcher);root.append(header);$('recipes').hidden=craftGridMode;if(!craftGridMode)return;
 root.append(make('p','Select an ingredient below, then click a square. Right-click or click an occupied square to clear it. Materials are consumed only when you craft.','tip'));
 const recipeIngredientsSet=new Set(GRID_RECIPES.flatMap(r=>r.pattern.flat()));const bar=make('div','','gridcraftpick');for(const id of (CFG.mode==='creative'?CREATIVE_INV.filter(n=>!REG[n].armor):Object.keys(inv).map(Number).filter(n=>inv[n]>0))){if(!recipeIngredientsSet.has(id))continue;const b=make('button','','gridcraftcell');b.type='button';b.title=REG[id].name;b.setAttribute('aria-label',REG[id].name);b.setAttribute('aria-pressed',String(craftSelected===id));const img=document.createElement('img');img.src=iconURL(id);img.alt='';b.append(img,make('small',CFG.mode==='creative'?'∞':String(inv[id])));b.onclick=()=>{craftSelected=id;renderCraftGrid();};bar.append(b);}root.append(bar);
 const line=make('div','','gridcraftline'),grid=make('div','','gridcraftcells');grid.style.gridTemplateColumns='repeat('+size+',1fr)';for(let i=0;i<craftCells.length;i++){const id=craftCells[i],b=make('button','','gridcraftcell');b.title=id?REG[id].name:'Empty crafting slot';b.setAttribute('aria-label','Crafting square '+(i+1)+': '+b.title);if(id){const img=document.createElement('img');img.src=iconURL(id);img.alt='';b.append(img);}b.onclick=()=>{if(id)craftCells[i]=0;else if(craftSelected){const used=craftCells.filter(n=>n===craftSelected).length;if(CFG.mode==='creative'||used<(inv[craftSelected]||0))craftCells[i]=craftSelected;}renderCraftGrid();};b.oncontextmenu=e=>{e.preventDefault();craftCells[i]=0;renderCraftGrid();};grid.append(b);}line.append(grid,make('span','→'));const rec=matchGrid(craftCells,size),out=make('button',rec?'Craft '+REG[rec.id].name+' ×'+rec.qty:'No matching recipe','mcbtn primary');out.disabled=!rec;if(rec){const icon=document.createElement('img');icon.src=iconURL(rec.id);icon.alt='';out.prepend(icon);}out.onclick=()=>{if(!rec)return;const ins=gridIngredients(craftCells);if(CFG.mode!=='creative'&&((inv[rec.id]||0)+rec.qty>999||!takeItems(ins))){showHint('Not enough ingredients or inventory space',2);renderInventory();return;}if(CFG.mode==='creative'){hotbar[sel]=rec.id;updateHotbarDOM();}else{addItem(rec.id,rec.qty,true);counters.crafts++;bumpQuest();S.craft();}craftCells.fill(0);renderInventory();};line.append(out);root.append(line);const clear=make('button','Clear crafting grid','mcbtn');clear.onclick=()=>{craftCells.fill(0);renderCraftGrid();};root.append(clear);
 const gear=make('div','','gridcraftgear');for(const [slot,id] of Object.entries(armorSlots)){const b=make('button',id?REG[id].name+' · remove':slot+' · empty','mcbtn');b.disabled=!id;b.onclick=()=>{if((inv[id]||0)>=999)return;armorSlots[slot]=0;addItem(id,1,true);updateArmor();renderInventory();};gear.append(b);}root.append(make('strong','Equipment'),gear);}

let mcInvPage=0,recipePage=0,lastRecipeFilter='';
function renderInventory(){
 gearPanel();
 $('invSlotN').textContent=sel+1;const recipeFilter=$('invSearch').value+'|'+$('craftOnly').checked+'|'+nearTable()+'|'+CFG.mode;if(recipeFilter!==lastRecipeFilter){recipePage=0;lastRecipeFilter=recipeFilter;}renderCraftGrid();
 const grid=$('invGrid');grid.innerHTML='';
 const allIds=(CFG.mode==='creative'?CREATIVE_INV:Object.keys(inv).map(Number).filter(id=>inv[id]>0).sort((a,b)=>a-b)).filter(id=>REG[id]&&blockMatches(id,$('invSearch').value));
 const cat=$('mcBlockCategory').value;const filtered=allIds.filter(id=>cat==='all'||(cat==='items'?REG[id].item:cat==='blocks'?!REG[id].item:REG[id].cls===cat&&!REG[id].item));
 const order=$('gearSort').value
 if(order!=='default')filtered.sort((a,b)=>(order==='qty'?(inv[b]||0)-(inv[a]||0):0)||REG[a].name.localeCompare(REG[b].name))
 mcInvPage=clamp(mcInvPage,0,Math.max(0,Math.ceil(filtered.length/96)-1));const ids=filtered.slice(mcInvPage*96,mcInvPage*96+96);$('mcPageStatus').textContent=`${filtered.length} entries · Page ${mcInvPage+1}/${Math.max(1,Math.ceil(filtered.length/96))}`;$('mcPrev').disabled=mcInvPage===0;$('mcNext').disabled=(mcInvPage+1)*96>=filtered.length;
 if(!ids.length){const d=document.createElement('div');d.className='tip emptyInventory';d.textContent=CFG.mode==='creative'?'No matching blocks. Clear the filter to see the creative palette.':'Inventory empty. Mine blocks to collect them.';grid.appendChild(d);}
 for(const id of ids){
  if(!blockMatches(id,$('invSearch').value))continue;
  const c=document.createElement('div');c.className='invcell';c.title=REG[id].name+(REG[id].referenceOnly?' · catalog only':'')+' · minecraft:'+(REG[id].mc||REG[id].name.toLowerCase().replace(/ /g,'_'));c.tabIndex=0;c.setAttribute('role','button');c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();c.click();}};
  const n=CFG.mode==='creative'?'∞':inv[id];
  c.innerHTML='<img src="'+iconURL(id)+'" alt=""><span class="cnt">'+n+'</span><span class="nm">'+REG[id].name+'</span>';
  c.addEventListener('click',()=>{
   if(REG[id].armor&&CFG.mode!=='creative'){equipArmor(id);return;}
   if(CFG.mode==='creative'||isPlaceable(id)||REG[id].food||REG[id].tool||REG[id].weapon||REG[id].usable||cropBySeed.has(id)||id===MC_IDS.bone_meal){hotbar[sel]=id;updateHotbarDOM();gearPanel();S.click();showItemName(REG[id].name);}
   else toast(REG[id].name+' is a crafting ingredient',{icon:id});
  });
  grid.appendChild(c);
 }
 const rl=$('recipes');rl.innerHTML='';let recipeRows=0;const recipeLimit=48;if(CFG.mode!=='creative'&&!nearTable()){const tip=document.createElement('p');tip.className='tip';tip.textContent='Basic crafting · place a crafting table and right-click / PUT to unlock advanced recipes.';rl.append(tip);}
 for(const r of (CFG.classicSurvival!==false?GRID_RECIPES.filter(r=>(r.shapeless?r.pattern.flat().filter(Boolean).length<=(nearTable()||CFG.mode==='creative'?9:4):r.pattern.length<=(nearTable()||CFG.mode==='creative'?3:2)&&r.pattern[0].length<=(nearTable()||CFG.mode==='creative'?3:2))).map(r=>({out:[r.id,r.qty],ins:gridIngredients(r.pattern.flat()),name:REG[r.id].name+(r.shapeless?' · shapeless':''),grid:true})):RECIPES)){
  if(CFG.mode!=='creative'&&(isFurnaceRecipe(r)||(!r.grid&&!tableRecipe(r)&&!nearTable())))continue;
  if(!r.name.toLowerCase().includes($('invSearch').value.toLowerCase())&&!REG[r.out[0]].name.toLowerCase().includes($('invSearch').value.toLowerCase()))continue;
  const row=document.createElement('div');row.className='rrow';
  const can=r.ins.every(([id,n])=>(inv[id]||0)>=n);
  if($('craftOnly').checked&&!can&&CFG.mode!=='creative')continue;
  if(recipeRows++<recipePage*recipeLimit||recipeRows>(recipePage+1)*recipeLimit)continue;
  let ins='';for(const [id,n] of r.ins){const have=inv[id]||0;ins+='<span class="rin '+(have>=n?'ok':'no')+'"><img src="'+iconURL(id)+'">'+have+' / '+n+'</span>';}
  row.innerHTML='<img class="out" src="'+iconURL(r.out[0])+'"><div class="rname">'+r.name+' ×'+r.out[1]+'<small>'+REG[r.out[0]].name+'</small></div><div class="rins">'+ins+'</div>';
  const btn=document.createElement('button');btn.className='mcbtn primary';btn.textContent='CRAFT';btn.disabled=!can&&CFG.mode!=='creative';
  btn.addEventListener('click',()=>{
   if(CFG.mode==='creative'||((inv[r.out[0]]||0)+r.out[1]<=999&&takeItems(r.ins))){
    if(CFG.mode==='creative'){hotbar[sel]=r.out[0];updateHotbarDOM();showItemName(REG[r.out[0]].name);return;}
    addItem(r.out[0],r.out[1],true);
    counters.crafts++;if(skillLevel('crafts'))addXP(skillLevel('crafts'));bumpQuest();
    S.craft();showItemName('+'+r.out[1]+' '+REG[r.out[0]].name);
    renderInventory();
   }else S.deny();
  });
  row.appendChild(btn);rl.appendChild(row);
 }
 const pages=Math.max(1,Math.ceil(recipeRows/recipeLimit));if(recipePage>=pages){recipePage=0;if(recipeRows)renderInventory();return;}const nav=document.createElement('div');nav.className='srow';const a=document.createElement('button'),b=document.createElement('button'),c=document.createElement('span');a.className=b.className='mcbtn';a.textContent='Previous';b.textContent='Next';a.disabled=recipePage===0;b.disabled=recipePage+1>=pages;c.textContent=recipeRows+' matching · '+GRID_RECIPES.length+' patterns · '+(recipePage+1)+' / '+pages;a.onclick=()=>{recipePage--;renderInventory()};b.onclick=()=>{recipePage++;renderInventory()};nav.append(a,c,b);rl.prepend(nav);
}
function renderQuests(){
 const l=$('questList');l.innerHTML='';
 for(const q of QUESTS){
  const done=qDone.has(q.k),v=Math.min(q.n,qCounter(q,counters));
  const row=document.createElement('div');row.className='qrow'+(done?' done':'');
  const rew=q.rew.map(([id,n])=>'+'+n+' '+REG[id].name).join(', ')+' · +'+q.xp+' XP';
  row.innerHTML='<img src="'+iconURL(q.icon)+'"><div class="qb"><div class="qt">'+q.t+'</div><div class="qd">'+q.d+'</div>'+
   '<div class="qbar"><div class="qfill" style="width:'+(v/q.n*100)+'%"></div></div><div class="qr">'+rew+'</div></div>'+
   (done?'<span class="chk">✓</span>':'<span style="font-size:17px;color:#c8b898">'+v+'/'+q.n+'</span>');
  l.appendChild(row);
 }
}
function updateClockHUD(){
 const hrs=(worldT*24+6)%24,hh=Math.floor(hrs),mm=Math.floor((hrs-hh)*60);
 $('clockTxt').textContent='Day '+dayCount+' · '+(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;
 const el=Math.sin(worldT*Math.PI*2);
 $('clockDot').style.background=el>0?'#ffd83d':'#8899ff';
 $('clockDot').style.boxShadow='0 0 8px '+(el>0?'#ffd83d':'#8899ff');
}
function facingName(){
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);
 if(Math.abs(fx)>Math.abs(fz))return fx>0?'East':'West';
 return fz>0?'South':'North';
}
function updateDebug(){
 const info=renderer.info.render;
 $('debug').textContent=
 'Voxelcraft 26.4  FPS '+fps+'\n'+
 'XYZ '+P.pos.x.toFixed(1)+' / '+P.pos.y.toFixed(1)+' / '+P.pos.z.toFixed(1)+'\n'+
 'Chunk '+(Math.floor(P.pos.x)>>4)+', '+(Math.floor(P.pos.z)>>4)+'  Facing '+facingName()+'\n'+
 'Biome '+BIOME_NAMES[columnInfo(Math.floor(P.pos.x),Math.floor(P.pos.z)).b]+'  Seed '+seedStr+'\n'+
 'Chunks '+chunks.size+'  Calls '+info.calls+'  Tris '+info.triangles+'\n'+
 'Mode '+CFG.mode+(P.fly?' (flying)':'')+'  Time '+worldT.toFixed(3);
}
function fillStats(){
 $('pStats').innerHTML='Day '+dayCount+' · Level '+P.level+'<br>'+counters.mined+' blocks mined · '+counters.placed+' placed · '+qDone.size+'/'+QUESTS.length+' advancements';
}

/* ============================== PANELS / FLOW ============================== */
const PANELS=['commands','inv','quests','help','settings','travel','arcade','workshop','station'];
function openPanel(name){
 if(name==='inv'&&isSpectator())return;panelFocus=document.activeElement;currentPanel=name;$(name).setAttribute('role','dialog');$(name).setAttribute('aria-modal','true');$(name).setAttribute('aria-label',name);setTimeout(()=>{if(currentPanel===name&&name!=='commands')$(name).querySelector('button,input,select')?.focus();},0);
 panelReturn=ST==='playing'?'play':(ST==='paused'?'pause':'title');
 if(ST==='playing'){uiOpen=true;miningHeld=false;placeHeld=false;for(const k in keys)keys[k]=false;tJumpHeld=tUpHeld=tDownHeld=tCrawlHeld=false;joyX=joyY=joyMag=0;sprintLatch=false;exitLock();}
 if(ST==='paused')$('pause').classList.add('hidden');
 for(const p of PANELS)$(p).classList.toggle('hidden',p!==name);
 if(name==='inv'&&isSpectator()){closePanel();return;}if(name==='inv'){lastBar=null;$('gearMsg').textContent=''; $('invSearch').value='';mcInvPage=0;renderInventory(); }
 if(name==='arcade')arcHub('games');if(name==='commands'){setTimeout(()=>$('cmdInput').focus(),0);cmdSuggest();}
 if(name==='station')renderStation();if(name==='quests')renderQuests();if(name==='workshop')renderWorkshop();
 if(name==='settings')syncSettingsUI();if(name==='travel'){gearTravel(); $('quickMode').value=CFG.mode;$('travelInfo').textContent='Current position: '+[P.pos.x,P.pos.y,P.pos.z].map(Math.floor).join(', ')+' · Seed: '+seedStr;$('travelMessage').textContent='';}
 S.click();
}
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!currentPanel)return;let nodes=[...$(currentPanel).querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length);if(!nodes.length)return;if(e.shiftKey&&(document.activeElement===nodes[0]||!nodes.includes(document.activeElement))){e.preventDefault();nodes.at(-1).focus();}else if(!e.shiftKey&&(document.activeElement===nodes.at(-1)||!nodes.includes(document.activeElement))){e.preventDefault();nodes[0].focus();}},true);
function closePanel(){
 if(currentPanel==='arcade')arcStop();if(currentPanel==='inv'||currentPanel==='station'){stationHit=null;craftCells.fill(0);craftSelected=0;}
 for(const k in keys)keys[k]=false;
 for(const p of PANELS)$(p).classList.add('hidden');
 currentPanel=null;panelFocus?.focus();
 S.click();
 if(panelReturn==='play'){uiOpen=false;requestLock();}
 else if(panelReturn==='pause'){$('pause').classList.remove('hidden');}
}
function openPause(){
 if(ST!=='playing')return;
 ST='paused';miningHeld=false;placeHeld=false;for(const k in keys)keys[k]=false;tJumpHeld=tUpHeld=tDownHeld=tCrawlHeld=false;joyX=joyY=joyMag=0;sprintLatch=false;saveGame(false);
 fillStats();
 $('pause').classList.remove('hidden');
 exitLock();
}
function resumeGame(){
 $('pause').classList.add('hidden');
 ST='playing';
 requestLock();
}
function quitToTitle(){
 cancelTrial('');arcStop();saveGame(false);
 ST='title';uiOpen=false;currentPanel=null;
 for(const p of PANELS)$(p).classList.add('hidden');
 $('pause').classList.add('hidden');$('death').classList.add('hidden');
 $('hud').classList.add('hidden');$('touchUI').classList.add('hidden');
 $('title').classList.remove('hidden','fade');
 $('bPlay').textContent=hardcoreDead?'Spectate World':'Continue World';
 exitLock();
}
let playStarted=0;function startPlay(){playStarted=performance.now();fallbackLook=!TOUCH&&$('dragAim').checked;
 if(!worldReady||currentPanel||switchingWorld)return;enforceHardcore();if(hardcoreDead)applyMode();
 aInit();aResume();
 ST='playing';
 $('title').classList.add('fade');
 setTimeout(()=>{$('title').classList.add('hidden');},480);
 $('hud').classList.remove('hidden');
 $('hud').classList.add('hudIn');
 if(TOUCH)$('touchUI').classList.remove('hidden');
 if(P.hp<=0){P.pos.copy(spawnV);P.hp=20;P.air=10;}
 updateHearts();updateAir();updateXPDOM();updateHotbarDOM();updateTracker();
 requestLock();
 if(fallbackLook)showHint('Hold right mouse to look • quick right-click to place',4);if(TOUCH)showHint('Left stick moves · drag right side to look · MINE / PUT / JUMP buttons',7);
 saveGame(false);if(!welcomed&&CFG.mode==='survival'){welcomed=true;
  setTimeout(()=>{if(ST==='playing')toast('Welcome to Voxelcraft!',{icon:1,gold:true});},400);
  setTimeout(()=>{if(ST==='playing')toast('Start: collect wood, craft planks, make tools.',{icon:7});},2000);
 }
}
/* NEXUS 26.4: world workshop */
const workshopPlans={
 'Starter cabin':(p)=>{for(let x=0;x<7;x++)for(let z=0;z<7;z++){p(x,0,z,9);p(x,4,z,9);for(let y=1;y<4;y++)if(x===0||x===6||z===0||z===6){if(z===0&&x===3&&y<3)continue;p(x,y,z,y===2&&(x===3||z===3)?10:7);}}},
 'Watchtower':p=>{for(let y=0;y<12;y++)for(let x=0;x<5;x++)for(let z=0;z<5;z++)if((x===0||x===4)&&(z===0||z===4)||y%4===0||y===11&&(x===0||x===4||z===0||z===4))p(x,y,z,12);for(let y=1;y<11;y++)p(1+(y%4),y,2,9);},
 'Garden pavilion':p=>{for(let x=0;x<9;x++)for(let z=0;z<9;z++){p(x,0,z,12);if(x%4===0&&z%4===0)for(let y=1;y<5;y++)p(x,y,z,7);if(x%2===0||z%2===0)p(x,5,z,9);}},
 'Stone bridge':p=>{for(let x=0;x<13;x++)for(let z=0;z<5;z++){p(x,0,z,12);if(z===0||z===4)p(x,1,z,12);if((x===0||x===12)&&(z===0||z===4))p(x,2,z,13);}},
 'Glass greenhouse':p=>{for(let x=0;x<9;x++)for(let z=0;z<7;z++){p(x,0,z,29);p(x,4,z,10);for(let y=1;y<4;y++)if(x===0||x===8||z===0||z===6){if(z===0&&x===4&&y<3)continue;p(x,y,z,y===1?12:10);}}},
 'Castle gate':p=>{for(let x=0;x<11;x++)for(let y=0;y<9;y++)for(let z=0;z<3;z++)if(x<3||x>7||y>=5&&y<8||y===8&&x%2===0)p(x,y,z,12);},
 'Desert pyramid':p=>{for(let y=0;y<7;y++)for(let x=y;x<13-y;x++)for(let z=y;z<13-y;z++)if(y===0||x===y||z===y||x===12-y||z===12-y)p(x,y,z,6);},
 'Lighthouse':p=>{for(let y=0;y<16;y++)for(let x=0;x<5;x++)for(let z=0;z<5;z++){if(y===0||y===15||x===0||x===4||z===0||z===4){if(y<3&&z===0&&x===2)continue;p(x,y,z,y>=12&&y<15?10:y%4<2?11:12);}}p(2,13,2,13);},
 'Forest shrine':p=>{for(let x=0;x<7;x++)for(let z=0;z<7;z++){p(x,0,z,28);if((x===0||x===6)&&(z===0||z===6))for(let y=1;y<5;y++)p(x,y,z,7);if(x===0||x===6||z===0||z===6)p(x,5,z,8);}p(3,1,3,13);},
 'Sky platform':p=>{for(let x=0;x<11;x++)for(let z=0;z<11;z++){p(x,0,z,27);if(x===0||x===10||z===0||z===10)p(x,1,z,10);if((x===0||x===10)&&(z===0||z===10))p(x,2,z,13);}},
 'Arena':p=>{for(let x=0;x<13;x++)for(let z=0;z<13;z++){p(x,0,z,5);if(x===0||x===12||z===0||z===12)for(let y=1;y<4;y++)if(!(z===0&&x>=5&&x<=7&&y<3))p(x,y,z,12);}},
 'Waterfront dock':p=>{for(let x=0;x<5;x++)for(let z=0;z<15;z++){p(x,0,z,9);if(z%4===0&&(x===0||x===4)){for(let y=-3;y<0;y++)p(x,y,z,7);p(x,1,z,7);p(x,2,z,22);}}}
};
let workshopUndo=[],contracts={day:0,base:{},done:[]};
const disciplines=[['Mining','mined',50,'Mining speed'],['Exploration','walked',500,'Stamina efficiency'],['Crafting','crafts',10,'Crafting XP bonus'],['Hunting','hunters',5,'Melee damage'],['Construction','placed',50,'Building XP bonus']];
function skillLevel(k){const s=disciplines.find(d=>d[1]===k);return Math.min(10,Math.floor(Math.sqrt((counters[k]||0)/s[2])));}
function contractList(){if(contracts.day!==dayCount){contracts={day:dayCount,base:{...counters},done:[]};}return disciplines.map(([name,k,step],i)=>({name,k,n:[20,300,5,3,25][i]+Math.floor(dayCount%5)*[5,50,1,1,5][i],xp:[35,45,35,60,40][i]}));}
function planCells(){const name=$('workPlan').value,rot=Number($('workRot').value),arr=new Map(),x0=Math.floor(P.pos.x)+Number($('workX').value),y0=Math.floor(P.pos.y)+Number($('workY').value),z0=Math.floor(P.pos.z)+Number($('workZ').value);if(![x0,y0,z0].every(Number.isSafeInteger)||Math.abs(x0-P.pos.x)>65||Math.abs(z0-P.pos.z)>65||Math.abs(y0-P.pos.y)>320)throw Error('Offsets must be whole numbers within 64 horizontal blocks and 320 vertical blocks.');workshopPlans[name]((x,y,z,id)=>{const [a,b]=rot===90?[-z,x]:rot===180?[-x,-z]:rot===270?[z,-x]:[x,z];const q=[x0+a,y0+y,z0+b,id];arr.set(q.slice(0,3).join(','),q);});return [...arr.values()];}
function workshopBatch(cells){const dirty=new Set();for(const [x,y,z,id] of cells){const cx=x>>4,cz=z>>4,r=ensureData(cx,cz),lx=x&15,lz=z&15,i=(lx*16+lz)*DEPTH+y-MIN_Y;const previous=r.data[i];if(previous!==id)delete stationData[[x,y,z].join(',')];r.data[i]=id;if(circuitRelevant(previous)||circuitRelevant(id))circuitWake(x,y,z);if(id)r.maxY=Math.max(y,r.maxY);if(fluidKind(id)||fluidDirs.some(([a,b,c])=>fluidKind(peekBlock(x+a,y+b,z+c))))aroundFluid(x,y,z);const k=ckey(cx,cz);if(!buckets.has(k))buckets.set(k,new Map());buckets.get(k).set(i,id);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)dirty.add(ckey(cx+a,cz+b));if(lx===0)dirty.add(ckey(cx-1,cz));if(lx===15)dirty.add(ckey(cx+1,cz));if(lz===0)dirty.add(ckey(cx,cz-1));if(lz===15)dirty.add(ckey(cx,cz+1));}for(const k of dirty){const r=chunks.get(k);queueMesh(r);}torchT=1;}
function workshopBuild(preview){try{if(CFG.mode!=='creative')throw Error('Creative mode required.');const cells=planCells(),changes=[],old=[];let blocked=0;for(const [x,y,z,id] of cells){if(!insideWorld(x,z)||y<MIN_Y+1||y>=WH)throw Error('Blueprint extends beyond world boundaries.');if(isSolid(id)&&P.pos.x+.3>x&&P.pos.x-.3<x+1&&P.pos.y+P.height>y&&P.pos.y<y+1&&P.pos.z+.3>z&&P.pos.z-.3<z+1)throw Error('Move away from the blueprint footprint.');const prev=getBlock(x,y,z);if(prev===id)continue;if(prev!==0&&!$('workReplace').checked){blocked++;continue;}changes.push([x,y,z,id]);old.push([x,y,z,prev,id]);}if(preview){$('workMsg').textContent=changes.length+' blocks to place · '+blocked+' existing blocks skipped · Y '+Math.min(...cells.map(c=>c[1]))+'–'+Math.max(...cells.map(c=>c[1]));return;}if(!changes.length)throw Error('Nothing to place.');workshopBatch(changes);workshopUndo.push(old);if(workshopUndo.length>5)workshopUndo.shift();$('workMsg').textContent='Built '+changes.length+' blocks. Undo available.';saveGame(false);}catch(e){$('workMsg').textContent=e.message;}}
function workshopBack(){if(CFG.mode!=='creative'||!workshopUndo.length){$('workMsg').textContent='No creative blueprint to undo.';return;}const old=workshopUndo.pop().filter(([x,y,z,id,placed])=>getBlock(x,y,z)===placed);const safe=old.filter(([x,y,z,id])=>!isSolid(id)||!(P.pos.x+.3>x&&P.pos.x-.3<x+1&&P.pos.y+P.height>y&&P.pos.y<y+1&&P.pos.z+.3>z&&P.pos.z-.3<z+1));workshopBatch(safe.map(a=>a.slice(0,4)));$('workMsg').textContent='Restored '+safe.length+' blocks; modified or unsafe blocks skipped.';saveGame(false);}
function renderWorkshop(){const list=$('workContracts');list.innerHTML='';for(const c of contractList()){const n=Math.min(c.n,Math.max(0,(counters[c.k]||0)-(contracts.base[c.k]||0))),done=contracts.done.includes(c.k),row=document.createElement('div');row.className='rrow';row.textContent=c.name+' · '+n+'/'+c.n+' · '+c.xp+' XP ';const b=document.createElement('button');b.className='mcbtn';b.textContent=done?'Claimed':'Claim';b.disabled=done||n<c.n||CFG.mode!=='survival';b.onclick=()=>{if(CFG.mode!=='survival'||contracts.done.includes(c.k))return;contracts.done.push(c.k);addXP(c.xp);saveGame(false);renderWorkshop();};row.append(b);list.append(row);} $('workSkills').textContent=disciplines.map(([name,k,,perk])=>name+' '+skillLevel(k)+'/10 · '+perk).join('\n');$('workSummary').textContent='Day '+dayCount+' · Level '+P.level+' · '+qDone.size+'/'+QUESTS.length+' advancements · '+CFG.mode;}
function architectImport(preview){try{if(CFG.mode!=='creative'||hardcore||!worldReady||ST==='title')throw Error('Enter a Creative world first.');let raw=window.OrbitStorage.getItem(accountScope('nexus.architect.transfer.v1'));if(!raw||raw.length>2000000)throw Error('Send a model from Voxel Architect using the same Nexus profile first.');let data=JSON.parse(raw);if(data.v!==1||!Array.isArray(data.cells)||data.cells.length<1||data.cells.length>8192)throw Error('Invalid model.');let offsets=['workX','workY','workZ'].map(k=>Number($(k).value));if(offsets.some(n=>!Number.isInteger(n)||Math.abs(n)>256))throw Error('Choose integer offsets from −256 to 256.');let origin=[Math.floor(P.pos.x),Math.floor(P.pos.y),Math.floor(P.pos.z)].map((n,i)=>n+offsets[i]);let cells=new Map(),blocked=0;for(const p of data.cells){if(!Array.isArray(p)||p.length!==4||!p.slice(0,3).every(n=>Number.isInteger(n)&&n>=0&&n<64)||typeof p[3]!=='string'||!/^[a-z0-9_]{1,100}$/.test(p[3]))throw Error('Invalid model cell');let id=MC_IDS[p[3]],x=origin[0]+p[0],y=origin[1]+p[1],z=origin[2]+p[2];if(!id||!REG[id]||REG[id].item||REG[id].hidden)throw Error('Unavailable block: '+p[3]);if(!insideWorld(x,z)||y<MIN_Y||y>=WH)throw Error('Model exceeds world limits');if(isSolid(id)&&P.pos.x+.3>x&&P.pos.x-.3<x+1&&P.pos.y+P.height>y&&P.pos.y<y+1&&P.pos.z+.3>z&&P.pos.z-.3<z+1)throw Error('Move clear of the build footprint');let prev=getBlock(x,y,z);if(prev===id)continue;if(prev!==0&&!$('workReplace').checked){blocked++;continue;}cells.set([x,y,z].join(','),[x,y,z,id]);}let changes=[...cells.values()];let msg=changes.length+' blocks to place · '+blocked+' occupied cells skipped · origin '+origin.join(', ');if(preview){$('workMsg').textContent=msg;return;}if(!changes.length)throw Error('Nothing to place. '+msg);if(!confirm('Place Architect model? '+msg))return;cmdBatch(changes);for(const [x,y,z,id] of changes)if(circuitRelevant(id))circuitWake(x,y,z);$('workMsg').textContent='Architect model placed. '+msg+' · Undo available.';saveGame(false);}catch(e){$('workMsg').textContent=e.message;}}
function bindWorkshop(){$('architectPreview').onclick=()=>architectImport(true);$('architectImport').onclick=()=>architectImport(false);for(const name of Object.keys(workshopPlans))$('workPlan').add(new Option(name,name));$('workXBtn').onclick=closePanel;$('workPreview').onclick=()=>workshopBuild(true);$('workBuild').onclick=()=>workshopBuild(false);$('workUndo').onclick=workshopBack;$('workOpen').onclick=()=>openPanel('workshop');$('workTop').onclick=()=>openPanel('workshop');}

function validateWorld(d){
 if(!d||typeof d!=='object'||d.v!==1||typeof d.seed!=='string'||d.seed.length>100||!Array.isArray(d.ed)||!Array.isArray(d.spawn)||d.spawn.length!==3||!d.spawn.every(Number.isFinite)||!d.p||![d.p.x,d.p.y,d.p.z].every(Number.isFinite)||!d.inv||typeof d.inv!=='object'||Array.isArray(d.inv)||!Array.isArray(d.hb)||d.hb.length!==9||!Array.isArray(d.qd))throw Error('Invalid world save');
 const num=(v,def,min,max)=>{if(v===undefined||v===null)return def;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid numeric save field');return v};
 const int=(v,def,min,max)=>{let n=num(v,def,min,max);if(!Number.isInteger(n))throw Error('Invalid integer save field');return n};
 const h=[64,256,320,384].includes(d.height)?d.height:64;
 if(d.seedEngine===64&&(!/^\d{1,20}$/.test(d.seed)||BigInt(d.seed)>SEED_MASK))throw Error('Invalid 64-bit seed');
 if(d.ed.length>3000000||!d.ed.every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isInteger)&&insideChunk(a[0],a[1])&&a[2]>=0&&a[2]<256*h&&(a[3]===0||REG[a[3]]&&!REG[a[3]].item)))throw Error('Invalid block edits');
 if(!d.hb.every(i=>Number.isInteger(i)&&(i===0||REG[i])))throw Error('Invalid hotbar');
 const inventory=Object.create(null);for(const [k,v] of Object.entries(d.inv)){if(!/^\d+$/.test(k)||!REG[k])throw Error('Invalid inventory ID');inventory[k]=int(v,0,0,999);}
 const cnt={};for(const k of [...Object.keys(counters),'altitude','depthReached'])cnt[k]=num(d.cnt?.[k],0,-1000000000000,1000000000000);
 const base={};for(const k of Object.keys(cnt))base[k]=num(d.contracts?.base?.[k],0,-1000000000000,1000000000000);
 const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&insideWorld(a[0],a[2])&&a[1]>=MIN_Y-32&&a[1]<=WH+128;
 const stations=Object.create(null);for(const [k,v] of Object.entries(d.stations||{}).slice(0,2048)){if(!/^-?\d+,-?\d+,-?\d+$/.test(k)||!v||typeof v!=='object')continue;const [x,y,z]=k.split(',').map(Number);if(!insideWorld(x,z)||y<MIN_Y||y>=WH)continue;const items=Object.create(null);for(const [id,n] of Object.entries(v.items||{}).slice(0,27)){if(/^\d+$/.test(id)&&REG[id]&&Number.isInteger(n)&&n>0&&n<=64)items[id]=n;}let j=v.job;const job=j&&Number.isInteger(j.id)&&REG[j.id]&&Number.isInteger(j.qty)&&j.qty>0&&j.qty<=64&&Number.isFinite(j.end)?{id:j.id,qty:j.qty,end:Math.min(Date.now()+10000,j.end)}:null;stations[k]={items,job};}const wear=Object.create(null);for(const [id,n] of Object.entries(d.wear||{})){if(/^\d+$/.test(id)&&REG[id]&&Number.isInteger(n)&&n>=0&&n<=Math.max(1561,REG[id].durability||0))wear[id]=n;}
 return {v:1,trailStep:Number.isInteger(d.trailStep)?clamp(d.trailStep,0,5):0,animals:validateAnimals(d.animals),saturation:num(d.saturation,25,0,100),exhaustion:num(d.exhaustion,0,0,4),hardcore:d.hardcore===true,hardcoreDead:d.hardcore===true&&(d.hardcoreDead===true||d.p.hp===0),name:typeof d.name==='string'?d.name.slice(0,80):'My World',seedLabel:typeof d.seedLabel==='string'?d.seedLabel.slice(0,4096):'',stations,wear,kits:[0,1,2].map(i=>validBar(d.kits?.[i])),drops:(Array.isArray(d.drops)?d.drops:[]).slice(-4096).filter(v=>v&&[v.x,v.y,v.z,v.life].every(Number.isFinite)&&insideWorld(v.x,v.z)&&v.y>=MIN_Y&&v.y<WH&&v.life>0&&v.life<=300).map(v=>({x:v.x,y:v.y,z:v.z,life:v.life,bar:validBar(v.bar),worn:Object.fromEntries(['helmet','chestplate','leggings','boots'].map(k=>[k,REG[v.worn?.[k]]?.armor===k?Number(v.worn[k]):0])),delay:num(v.delay,0,0,2),waitForExit:v.waitForExit===true,thrown:v.thrown===true,col:num(v.col,0xc79855,0,0xffffff),items:Object.fromEntries(Object.entries(v.items||{}).filter(([id,n])=>/^\d+$/.test(id)&&REG[id]&&Number.isInteger(n)&&n>0&&n<=1000))})),armor:Object.fromEntries(['helmet','chestplate','leggings','boots'].map(k=>[k,REG[d.armor?.[k]]?.armor===k?Number(d.armor[k]):0])),savedAt:num(d.savedAt,0,0,1e15),height:h,minY:h===384?-64:0,jpTerrain:d.jpTerrain===true,jpExtra:jpExtra.slice(),jpItems:extraItems.slice(),terrain:[1,2,3,4,5,6,7,8,9].includes(d.terrain)?d.terrain:1,seedEngine:d.seedEngine===64?64:32,worldWidth:WORLD_BORDER*2,seed:d.seed,spawn:d.spawn.slice(),p:{x:d.p.x,y:d.p.y,z:d.p.z,yaw:num(d.p.yaw,0,-1e12,1e12),pitch:num(d.p.pitch,0,-Math.PI,Math.PI),hp:num(d.p.hp,20,0,20),air:num(d.p.air,10,0,10),xp:num(d.p.xp,0,0,1e12),fly:d.p.fly===true},inv:inventory,hb:d.hb.slice(),sel:int(d.sel,0,0,8),cnt,qd:d.qd.filter(x=>typeof x==='string'&&QUESTS.some(q=>q.k===x)),t:num(d.t,.06,0,1),day:int(d.day,1,1,1e9),ed:d.ed,mode:MODES.includes(d.mode)?d.mode:'survival',terra:Object.fromEntries(['food','water','energy'].map(k=>[k,num(d.terra?.[k],100,0,100)])),contracts:{day:int(d.contracts?.day,0,0,1e9),base,done:Array.isArray(d.contracts?.done)?d.contracts.done.filter(k=>disciplines.some(a=>a[1]===k)):[]},horizonHome:xyz(d.horizonHome)?d.horizonHome.slice():null,waypoints:Array.isArray(d.waypoints)?d.waypoints.filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&xyz(a.slice(1))).slice(0,12).map(a=>[a[0].slice(0,40),...a.slice(1)]):[]};
}
let cachedWorld=null,worldDB=null,saveChain=Promise.resolve(),saveStamp=0,storedChunks=null;
const WORLD_INDEX=accountScope('voxelcraft.worldSlots.v1'),ACTIVE_SLOT=accountScope('voxelcraft.activeSlot.v1');
let slotID='legacy',worldSlots=[],switchingWorld=false,slotIndexError=false,saveWriteFailed=false;
function readSlots(){try{const a=JSON.parse(window.OrbitStorage.getItem(WORLD_INDEX)||'[]');if(!Array.isArray(a))throw Error('Invalid world list');worldSlots=a.filter(x=>x&&typeof x.id==='string'&&/^(legacy|w-[a-f0-9-]{36})$/.test(x.id)&&typeof x.name==='string').map(x=>({id:x.id,name:x.name.slice(0,80),hardcore:x.hardcore===true,dead:x.dead===true,at:Number(x.at)||0}));const id=window.OrbitStorage.getItem(ACTIVE_SLOT);if(worldSlots.some(x=>x.id===id))slotID=id;}catch{slotIndexError=true;}}
function writeSlots(){window.OrbitStorage.setItem(WORLD_INDEX,JSON.stringify(worldSlots));window.OrbitStorage.setItem(ACTIVE_SLOT,slotID);}
function drawSlots(){const q=$('worldSlots');if(!q)return;q.replaceChildren();for(const w of worldSlots.slice().sort((a,b)=>b.at-a.at)){const o=new Option(w.name+(w.hardcore?(w.dead?' · Hardcore (spectator)':' · Hardcore'):''),w.id);q.add(o);}if(!worldSlots.some(w=>w.id===slotID))q.add(new Option('Current unsaved world',slotID));q.value=slotID;}
function rememberSlot(d){if(!d)return;const entry={id:slotID,name:d.name||worldName,hardcore:!!d.hardcore,dead:!!d.hardcoreDead,at:d.savedAt||Date.now()};worldSlots=worldSlots.filter(x=>x.id!==slotID);worldSlots.push(entry);try{writeSlots();}catch{slotIndexError=true;saveMessage('World list could not be saved — export a backup',true);}drawSlots();}
function slotStorageKey(){return accountScope(slotID==='legacy'?'voxelcraft.save':'voxelcraft.save.'+slotID);}
function slotDatabase(){return accountScope(slotID==='legacy'?'voxelcraft.worlds':'voxelcraft.worlds.'+slotID);}
async function selectSlotWorld(id){if(switchingWorld||preparing||ST!=='title'||id===slotID)return;switchingWorld=true;const old=slotID,previous=cachedWorld;try{await saveChain;if(saveWriteFailed)throw Error("Current world could not be saved. Export a backup first.");if(worldDB)worldDB.close();worldDB=null;storedChunks=null;slotID=id;cachedWorld=null;await restoreWorld();if(!cachedWorld)throw Error('World data is unavailable');writeSlots();prepareWorld(cachedWorld.seed,cachedWorld);}catch(err){if(worldDB)worldDB.close();worldDB=null;storedChunks=null;slotID=old;cachedWorld=previous;try{writeSlots()}catch{}saveMessage('Could not open selected world: '+err.message,true);}finally{switchingWorld=false;drawSlots();}}
async function allocateSlot(name){if(slotIndexError)throw Error('World list storage unavailable. Export your world before continuing.');await saveChain;if(saveWriteFailed)throw Error("Current world could not be saved. Export a backup first.");const id='w-'+(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5'));const before=slotID;slotID=id;worldSlots.push({id,name,hardcore:false,dead:false,at:Date.now()});try{writeSlots();}catch(err){worldSlots=worldSlots.filter(x=>x.id!==id);slotID=before;throw err;}if(worldDB)worldDB.close();worldDB=null;storedChunks=null;cachedWorld=null;drawSlots();}

function openWorldDB(){if(worldDB)return Promise.resolve(worldDB);return new Promise((res,rej)=>{const r=indexedDB.open(slotDatabase(),1);r.onupgradeneeded=()=>{r.result.createObjectStore('world');r.result.createObjectStore('chunks')};r.onsuccess=()=>{worldDB=r.result;res(worldDB)};r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('Database blocked'));});}
function dbWorld(mode,d){return openWorldDB().then(db=>new Promise((res,rej)=>{const tx=db.transaction(['world','chunks'],mode==='get'?'readonly':'readwrite'),w=tx.objectStore('world'),c=tx.objectStore('chunks');let result=null;const fail=()=>{storedChunks=null;rej(tx.error||Error('World database transaction failed'));};tx.onerror=tx.onabort=fail;if(mode==='get'){const a=w.get('active'),b=c.getAll();tx.oncomplete=()=>{storedChunks=new Map((b.result||[]).map(g=>[ckey(g.cx,g.cz),JSON.stringify(g.ed)]));if(a.result){result=a.result;result.ed=(b.result||[]).flatMap(q=>q.ed.map(([i,id])=>[q.cx,q.cz,i,id]));}res(result);};return;}if(!d){c.clear();w.delete('active');tx.oncomplete=()=>{storedChunks=new Map();res();};return;}const {ed,...meta}=d;w.put(meta,'active');const groups=new Map();for(const [cx,cz,i,id] of ed){const k=ckey(cx,cz);if(!groups.has(k))groups.set(k,{cx,cz,ed:[]});groups.get(k).ed.push([i,id]);}const next=new Map();if(!storedChunks)c.clear();else for(const k of storedChunks.keys())if(!groups.has(k))c.delete(k);for(const [k,g] of groups){const sig=JSON.stringify(g.ed);next.set(k,sig);if(!storedChunks||storedChunks.get(k)!==sig)c.put(g,k);}tx.oncomplete=()=>{storedChunks=next;res();};}));}
function saveMessage(msg,bad=false){$('emergencyExport').hidden=!bad;for(const id of ['saveStatus','titleSaveStatus']){let e=$(id);if(e){e.textContent=msg;e.classList.toggle('saveError',bad);}}}
function persistWorld(d,loud=false){d=d?structuredClone(d):null;if(d)d.savedAt=Date.now();cachedWorld=d;const stamp=++saveStamp;saveMessage('Saving…');saveChain=saveChain.catch(()=>{}).then(async()=>{try{await dbWorld('put',d);saveWriteFailed=false;try{window.OrbitStorage.removeItem(slotStorageKey())}catch{}if(stamp===saveStamp)saveMessage(d?'Saved '+new Date().toLocaleTimeString():'New world · not saved yet');if(d)rememberSlot(d);if(loud&&d)toast('World saved ✓',{icon:9});}catch(err){try{if(d)window.OrbitStorage.setItem(slotStorageKey(),JSON.stringify(d));else window.OrbitStorage.removeItem(slotStorageKey());saveWriteFailed=false;if(stamp===saveStamp)saveMessage('Saved locally (limited storage)');if(d)rememberSlot(d);}catch(e){saveWriteFailed=true;if(stamp===saveStamp)saveMessage('SAVE FAILED — export your world now',true);toast('Save failed. Export your world to keep it.',{icon:18,dur:6500});}}});return saveChain;}
async function restoreWorld(){try{let local=null;try{local=JSON.parse(window.OrbitStorage.getItem(slotStorageKey())||'null')}catch{}let d=local;try{const db=await dbWorld('get');if(db&&(!local||(db.savedAt||0)>=(local.savedAt||0)))d=db;}catch{}if(d){jpRemapSave(d);cachedWorld=validateWorld(d);rememberSlot(cachedWorld);saveMessage('Saved world loaded');}else saveMessage('New world · not saved yet');}catch(e){saveMessage('Stored world could not be loaded — original data kept',true);}}

function saveGame(loud){
 try{
  const ed=[];
  for(const [k,bk] of buckets){const [cx,cz]=k.split(",").map(Number);
   for(const [i,id] of bk)ed.push([cx,cz,i,id]);}
  const d={v:1,trailStep,animals:validateAnimals([...savedAnimals,...mcSummons.filter(m=>m.persistent&&m.hp>0).map(animalRecord)]),saturation,exhaustion,hardcore,hardcoreDead,name:worldName,seedLabel,stations:stationData,wear:toolWear,armor:armorSlots,kits,drops:deathDrops.map(({mesh,...d})=>d),jpTerrain,jpExtra:jpExtra.slice(),jpItems:extraItems.slice(),height:DEPTH,minY:MIN_Y,contracts,horizonHome,waypoints:worldPins,terrain:terrainProfile,seedEngine,worldWidth:WORLD_BORDER*2,terra:{food:terra.food,water:terra.water,energy:terra.energy},seed:seedStr,spawn:[spawnV.x,spawnV.y,spawnV.z],
   p:{x:P.pos.x,y:P.pos.y,z:P.pos.z,yaw:P.yaw,pitch:P.pitch,hp:P.hp,air:P.air,xp:P.xp,fly:P.fly},
   inv,hb:hotbar,sel,cnt:counters,qd:[...qDone],t:worldT,day:dayCount,ed,mode:CFG.mode};
  return persistWorld(d,loud);
 }catch(e){saveMessage('SAVE FAILED — export your world now',true);toast('Could not prepare save',{icon:18});}
}
function loadSaveData(){return cachedWorld;}
function applySavePre(d){
 buckets.clear();
 for(const [cx,cz,oldIndex,id] of d.ed){const oldH=[64,256,320,384].includes(d.height)?d.height:64,oldMin=oldH===384?-64:0,y=oldIndex%oldH+oldMin;if((id!==0&&!REG[id])||!insideChunk(cx,cz)||oldIndex<0||oldIndex>=256*oldH||y<MIN_Y||y>=WH)continue;const i=Math.floor(oldIndex/oldH)*DEPTH+y-MIN_Y;const k=ckey(cx,cz);let bk=buckets.get(k);if(!bk){bk=new Map();buckets.set(k,bk);}bk.set(i,id);}
 inv={};for(const k in d.inv)inv[+k]=d.inv[k];
 hotbar=d.hb.slice();sel=d.sel||0;
 counters=Object.assign({},counters,d.cnt);
 qDone=new Set(d.qd);
 worldT=d.t||.06;dayCount=d.day||1;
 if(MODES.includes(d.mode))CFG.mode=d.mode;enforceHardcore();
 spawnV=V3(d.spawn[0],d.spawn[1],d.spawn[2]);
 if(!d.hardcore&&d.p.hp===0)for(const drop of deathDrops)if(!drop.thrown&&Math.hypot(drop.x-d.spawn[0],drop.y-d.spawn[1],drop.z-d.spawn[2])<2.5)drop.waitForExit=true;
 pendingPlayer=!d.hardcore&&d.p.hp===0?{...d.p,x:d.spawn[0],y:d.spawn[1],z:d.spawn[2],hp:20,air:10,fly:false}:d.p;if(!d.hardcore&&d.p.hp===0){terra.food=terra.water=terra.energy=100;saturation=25;exhaustion=0;}
}
function applyPendingPlayer(){
 if(!pendingPlayer)return;
 const p=pendingPlayer;pendingPlayer=null;
 P.pos.set(clamp(Number(p.x)||0,-WORLD_BORDER+.5,WORLD_BORDER-.5),clamp(Number.isFinite(Number(p.y))?Number(p.y):2,MIN_Y-32,WH+128),clamp(Number(p.z)||0,-WORLD_BORDER+.5,WORLD_BORDER-.5));P.yaw=p.yaw||0;P.pitch=p.pitch||0;
 P.hp=p.hp;P.air=p.air==null?10:p.air;P.xp=p.xp||0;P.level=Math.floor(P.xp/60)+1;P.fly=isSpectator()||(!!p.fly&&CFG.mode==='creative');resetMovement();
}
let preparing=false;
function prepareWorld(seed,save){
 if(preparing)return;stopRelay();markedDrop=null;guideClock=0;lastBar=null;kits=[0,1,2].map(i=>validBar(save?.kits?.[i]));$('gearHud').hidden=true;lastMelee=-Infinity;trailStep=save?.trailStep||0;grove.clear();corner=null;historyV.length=0;activeCrops.clear();cropClock=0;horizonSand.length=0;fluidQueue.clear();circuitQueue.clear();litTNT.clear();clearDropMeshes();deathDrops=(save?.drops||[]).map(d=>({...d,mesh:null}));saturation=save?.saturation??25;exhaustion=save?.exhaustion??0;if(save){hardcore=save.hardcore===true;hardcoreDead=hardcore&&save.hardcoreDead===true;try{if(hardcore&&window.OrbitStorage.getItem(accountScope("voxelcraft.hardcoreEnded."+slotID))==="1")hardcoreDead=true}catch{}worldName=save.name||"My World";seedLabel=save.seedLabel||"";}else{hardcoreDead=false;}enforceHardcore();jpTerrain=save?!!save.jpTerrain:true;cmdScores=Object.create(null);cmdTags=new Set();cmdEffects={};cmdBars=Object.create(null);cmdTeams=Object.create(null);cmdTeam="";cmdScheduled=[];cmdFrozen=false;cmdAdvanceTime=cmdAdvanceWeather=cmdSave=true;cmdDrawBars();mcClear();savedAnimals=validateAnimals(save?.animals);workshopUndo=[];contracts=save?.contracts&&Array.isArray(save.contracts.done)&&save.contracts.base?save.contracts:{day:0,base:{},done:[]};activeTrial=null;worldPins=Array.isArray(save?.waypoints)?save.waypoints.filter(p=>Array.isArray(p)&&p.length===4&&typeof p[0]==='string'&&p.slice(1).every(Number.isFinite)).slice(0,12):[];$('trialHUD').classList.add('hidden');for(const c of horizonEnemies)scene.remove(c.g);horizonEnemies=[];horizonSand=[];horizonHome=save?.horizonHome||null;horizonTravel=0;preparing=true;worldReady=false;terrainProfile=save?([2,3,4,5,6,7,8].includes(save.terrain)?save.terrain:1):$('landType').value==='vale'?8:7;WATER_Y=terrainProfile>=7?63:14;legacyTerrain=terrainProfile===1;terra.timer=0;terra.wet=0;Object.assign(terra,{food:100,water:100,energy:100},save&&save.terra||{});
 $('bPlay').disabled=true;$('bPlay').textContent='Generating…';
 $('loadWrap').classList.remove('hidden');$('loadFill').style.width='0%';$('loadTxt').textContent='Generating terrain…';
 resetMeshPool();for(const r of [...chunks.values()])dropChunk(r);
 buildQueue=[];lastCCX=1e9;lastCCZ=1e9;
 for(const c of critters){scene.remove(c.g);scene.remove(c.blob);}critters.length=0;
 for(const o of orbs)scene.remove(o.m);orbs.length=0;
 parts.length=0;celebration=[];
 buckets.clear();resetCounters();qDone=new Set();
 inv={};hotbar=Array(9).fill(0);sel=0;stationData=save?.stations||Object.create(null);toolWear=save?.wear||Object.create(null);armorSlots=save?.armor||{helmet:0,chestplate:0,leggings:0,boots:0};stationHit=null;updateArmor();
 worldT=.06;dayCount=1;nightActive=false;diedThisNight=false;prevElev=1;
 P.hp=20;P.air=10;P.xp=0;P.level=1;P.fly=false;P.inWater=P.headWater=P.sneak=false;resetMovement();P.drownT=0;P.jumpBuf=P.coyote=0;syncWaterTouch();P.vel.set(0,0,0);P.fallDist=0;
 if(save){seedStr=save.seed;applySavePre(save);}
 else{seedStr=normalizeSeed64(seed);spawnV=null;pendingPlayer=null;}
 initNoise(seedStr,save?(save.seedEngine===64?64:32):64);startTerrainWorker();
 if(!spawnV||!insideWorld(spawnV.x,spawnV.z))spawnV=findSpawn();
 if(pendingPlayer&&!insideWorld(Number(pendingPlayer.x),Number(pendingPlayer.z)))pendingPlayer={...pendingPlayer,x:spawnV.x,y:spawnV.y,z:spawnV.z};
 P.pos.copy(spawnV);if(!save){let best=-1;for(let a=0;a<16;a++){let yaw=a*Math.PI/8,score=0;for(let k=1;k<=24;k++){let x=Math.floor(spawnV.x-Math.sin(yaw)*k),z=Math.floor(spawnV.z-Math.cos(yaw)*k);if(columnInfo(x,z).h>=spawnV.y+1||isSolid(k<=8?getBlock(x,Math.floor(spawnV.y+1.6),z):peekBlock(x,Math.floor(spawnV.y+1.6),z)))break;score++;}if(score>best){best=score;P.yaw=yaw;}}P.pitch=0;if(terrainProfile===8){P.yaw=0;P.pitch=.26;worldT=.16;if(CFG.mode==='creative'){hotbar=[9,7,4,10,11,8,13,22,1]}else if(CFG.mode==='survival'&&!hardcore){hotbar[0]=22;inv[22]=4;hotbar[1]=9;inv[9]=8;}}
 saveMessage('New world · not saved yet');}
 const list=[];
 const scx=Math.floor(pendingPlayer?pendingPlayer.x:spawnV.x)>>4,scz=Math.floor(pendingPlayer?pendingPlayer.z:spawnV.z)>>4;
 for(let dx=-1;dx<=1;dx++)for(let dz=terrainProfile===8&&!save?-2:-1;dz<=1;dz++)if(insideChunk(scx+dx,scz+dz))list.push({cx:scx+dx,cz:scz+dz,d:dx*dx+dz*dz});
 list.sort((a,b)=>a.d-b.d);
 let i=0;
 function batch(){
  const t0=performance.now();
  while(i<list.length&&performance.now()-t0<24){
   const q=list[i];for(const pre of list.slice(i,i+5))requestNeighbours(pre.cx,pre.cz);if(!requestNeighbours(q.cx,q.cz))break;if(!buildMeshes(ensureData(q.cx,q.cz)))break;i++;
  }
  $('loadFill').style.width=(i/list.length*100)+'%';
  processDirty();if(i<list.length||list.some(q=>!chunks.get(ckey(q.cx,q.cz))?.built))setTimeout(batch,12);
  else{
   worldReady=true;preparing=false;
   applyPendingPlayer();applyMode();syncSettingsUI();$("worldName").value=worldName;$("newHardcore").checked=hardcore;drawSlots();
   $('loadTxt').textContent='World ready!';
   setTimeout(()=>{$('loadWrap').classList.add('hidden');},500);
   $('bPlay').disabled=false;
   $('bPlay').textContent=hardcoreDead?'Spectate World':save?'Continue World':'Enter World';
   $('seedIn').value=seedLabel||seedStr;$('seedStatus').textContent=seedEngine===64?'Active 64-bit seed: '+seedStr:'Legacy seed: '+seedStr+' · New World upgrades the generator.';if(!save&&slotID!=='legacy')saveGame(false);
   updateHotbarDOM();updateHearts();updateAir();updateXPDOM();updateTracker();
  }
 }
 setTimeout(batch,30);
}
async function newWorldFromInput(){
 if(preparing||switchingWorld||ST!=='title')return;switchingWorld=true;
 
 const raw=$('seedIn').value,name=$('worldName').value.trim().slice(0,80)||'New World',hc=$('newHardcore').checked,mode=$('titleMode').value;
 try{const seed=normalizeSeed64(raw);await allocateSlot(name);worldName=name;seedLabel=raw;hardcore=hc;hardcoreDead=false;document.querySelectorAll('.fieldOptions').forEach(b=>b.open=false);CFG.mode=hc?'survival':mode;enforceHardcore();prepareWorld(seed,null);S.click();}catch(err){saveMessage('Could not create world: '+err.message,true);}finally{switchingWorld=false;}
}

/* ============================== SETTINGS ============================== */
function loadSettings(){
 try{const s=window.OrbitStorage.getItem(accountScope('voxelcraft.settings'));if(s){const old=JSON.parse(s);CFG=Object.assign({},CFG_DEF,old);CFG.keepItems=old.keepItems===true;if(!old.sunAudio)CFG.mus=0;CFG.sunAudio=true;}}catch(e){}
 CFG.rd=clamp(Math.round(CFG.rd)||4,2,12);if(!MODES.includes(CFG.mode))CFG.mode="survival";
}
function persistSettings(){enforceHardcore();try{window.OrbitStorage.setItem(accountScope('voxelcraft.settings'),JSON.stringify(CFG));}catch(e){}}
function syncSettingsUI(){enforceHardcore();syncHardcore();$('moveLayout').value=CFG.moveLayout||'wasd';$('javaControls').checked=CFG.javaControls!==false;$('sprintKey').textContent=CFG.javaControls!==false?'CTRL':'SHIFT';$('sneakKey').textContent=CFG.javaControls!==false?'SHIFT / C':'C';if($('allowCheats'))$('allowCheats').checked=CFG.allowCheats!==false;
 jpSync();
 mcSync();
 $('sRD').value=CFG.rd;$('sRDv').textContent=CFG.rd;
 $('sFOV').value=CFG.fov;$('sFOVv').textContent=CFG.fov;
 $('sSens').value=CFG.sens;$('sSensv').textContent=CFG.sens.toFixed(2);
 $('sMus').value=CFG.mus;$('sMusv').textContent=Math.round(CFG.mus*100)+'%';
 $('sSfx').value=CFG.sfx;$('sSfxv').textContent=Math.round(CFG.sfx*100)+'%';
 $('sPart').checked=CFG.part;$('sClouds').checked=CFG.clouds;$('sJump').checked=CFG.autojump;
 $('terraQuality').value=CFG.quality;$('terraWeather').value=CFG.weather;$('terraNeeds').checked=CFG.needs;$('classicSurvival').checked=CFG.classicSurvival!==false;document.body.classList.toggle('classic-survival',CFG.classicSurvival!==false);$('horizonDifficulty').value=CFG.difficulty;applyTerraQuality();
 $('strictTools').checked=CFG.strictTools;$('keepItems').checked=CFG.keepItems;$('guideToggle').checked=CFG.gearGuide!==false;$('sMode').value=CFG.mode;$('quickMode').value=CFG.mode;$('titleMode').value=CFG.mode;$('sDay').value=''+CFG.dayLen;
}
let spectatorSpeed=1,previousMode='survival';
function applyMode(){enforceHardcore();syncHardcore();
 if(activeTrial&&CFG.mode!=='survival')cancelTrial('Trial cancelled: Survival required.');
 if(previousMode==='spectator'&&!isSpectator()){const x=Math.floor(P.pos.x),z=Math.floor(P.pos.z),y=Math.floor(P.pos.y);if(y<MIN_Y+1||isSolid(getBlock(x,y,z))||isSolid(getBlock(x,y+1,z))){P.pos.y=safeSurface(x,z);}}
 if(invulnerable()){P.hp=20;P.air=10;}P.fly=isSpectator()||(CFG.mode==='creative'&&P.fly);resetMovement();P.vel.set(0,0,0);P.fallDist=0;miningHeld=placeHeld=false;previousMode=CFG.mode;
 if(CFG.mode!=='creative')hotbar=hotbar.map(id=>inv[id]>0?id:0);lastHp=-1;lastAir=-1;$('bottomHud').style.display=isSpectator()?'none':'flex';$('xpWrap').style.display=invulnerable()?'none':'';$('statusRow').style.display=invulnerable()?'none':'';$('cross').style.display=isSpectator()?'none':'';$('terraHud').style.display=invulnerable()?'none':'';$('modeLabel').textContent=hardcore?(hardcoreDead?'HARDCORE · SPECTATOR':'HARDCORE'):CFG.mode.toUpperCase();$('titleMode').value=CFG.mode;$('sMode').value=CFG.mode;$('tMine').style.display=isSpectator()?'none':'';$('tPlace').style.display=canEdit()?'':'none';
 updateHearts();updateAir();updateHotbarDOM();
 syncWaterTouch();
}
function bindSettings(){gearBind();
 window.nexusBeforeAccountSwitch=async()=>{if(preparing||switchingWorld||ST!=='title')throw Error('Return to the world menu first.');await saveChain;if(saveWriteFailed)throw Error('Save failed. Export your world before switching profiles.');};
 const ac=window.NexusAccount;ac?.attach('worldAccount');
 const cloud=$('cloudWorlds');if(cloud){cloud.hidden=ac?.identity.kind!=='cloud';cloud.onclick=async()=>{if(preparing||switchingWorld||ST!=='title')return;let dlg=$('cloudDialog');if(!dlg)return;dlg.showModal();await refreshCloud();};}
 async function refreshCloud(){const status=$('cloudStatus'),items=$('cloudList');status.textContent='Loading backups…';items.replaceChildren();try{const res=await ac.api('worlds','GET',undefined,true);status.textContent=res.worlds.length+' / 20 cloud backups';for(const w of res.worlds){const row=document.createElement('div');row.className='cloudRow';const t=document.createElement('span');t.textContent=w.name+' · '+new Date(w.at).toLocaleString()+' · '+Math.ceil(w.size/1024)+' KB';const load=document.createElement('button');load.textContent='Restore as new world';load.onclick=async()=>{if(preparing||switchingWorld)return;switchingWorld=true;try{status.textContent='Downloading…';let d=await ac.api('worlds/'+w.id,'GET',undefined,true);jpRemapSave(d);d=validateWorld(d);await allocateSlot(d.name||'Cloud world');await persistWorld(d);$('cloudDialog').close();prepareWorld(d.seed,d);}catch(err){status.textContent=err.message;}finally{switchingWorld=false;}};const del=document.createElement('button');del.textContent='Delete backup';del.onclick=async()=>{if(!confirm('Delete this cloud backup? Local worlds are unchanged.'))return;try{await ac.api('worlds/'+w.id,'DELETE',undefined,true);await refreshCloud()}catch(err){status.textContent=err.message}};row.append(t,load,del);items.append(row);}}catch(err){status.textContent=err.message;}}
 $('cloudClose').onclick=()=>$('cloudDialog').close();$('cloudBackup').onclick=async()=>{if(preparing||switchingWorld)return;const status=$('cloudStatus'),btn=$('cloudBackup');btn.disabled=true;try{await saveGame(false);if(!cachedWorld)throw Error('No world is available');if(saveWriteFailed)throw Error('Local save failed; export a backup first');status.textContent='Uploading a new cloud snapshot…';await ac.api('worlds','POST',cachedWorld,true);await refreshCloud();status.textContent='Backup saved to your cloud account.';}catch(err){status.textContent=err.message}finally{btn.disabled=false;}};

 jpBind();
 mcBind();
 $('javaControls').onchange=e=>{CFG.javaControls=e.target.checked;syncSettingsUI();persistSettings();};
 $('strictTools').onchange=e=>{CFG.strictTools=e.target.checked;persistSettings();};$('keepItems').onchange=e=>{CFG.keepItems=e.target.checked;persistSettings();};
 $('horizonDifficulty').onchange=e=>{CFG.difficulty=e.target.value;persistSettings();};
 $('emergencyExport').onclick=()=>$('exportWorld').click();$('exportWorld').onclick=()=>{try{if(ST==='playing'||ST==='paused')saveGame(false);const raw=cachedWorld?JSON.stringify(cachedWorld):null;if(!raw){alert('Save a world first.');return;}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='voxelcraft-'+(worldName.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,40)||'world')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}catch(e){alert('Export failed.');}};
 $('importWorld').onclick=()=>$('worldFile').click();$('worldFile').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>90000000)throw Error('Save too large');let d=JSON.parse(await f.text());jpRemapSave(d);d=validateWorld(d);if(d.v!==1||typeof d.seed!=='string'||!Array.isArray(d.ed)||!Array.isArray(d.spawn)||d.spawn.length!==3||!d.p||!d.inv||!Array.isArray(d.hb)||d.hb.length!==9||!Array.isArray(d.qd)||!d.hb.every(i=>i===0||REG[i])||!Object.keys(d.inv).every(i=>REG[i])||!d.ed.every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isInteger)&&insideChunk(a[0],a[1])&&a[2]>=0&&a[2]<256*([64,256,320,384].includes(d.height)?d.height:64)&&(a[3]===0||REG[a[3]]&&!REG[a[3]].item)))throw Error('Invalid save');if(d.seedEngine===64&&(!/^\d{1,20}$/.test(d.seed)||BigInt(d.seed)>SEED_MASK))throw Error('Invalid 64-bit seed');if(!d.spawn.every(Number.isFinite)||![d.p.x,d.p.y,d.p.z].every(Number.isFinite))throw Error('Invalid player position');if(preparing)throw Error('World is still generating');if(switchingWorld)throw Error('World switch in progress');switchingWorld=true;try{if(ST!=='title'){quitToTitle();}panelReturn='title';closePanel();$('pause').classList.add('hidden');await allocateSlot(d.name||'Imported world');await persistWorld(d);prepareWorld(d.seed,d);}finally{switchingWorld=false;}}catch(err){alert('Import failed: '+err.message);}e.target.value='';};

 $('terraQuality').addEventListener('change',e=>{CFG.quality=e.target.value;applyTerraQuality();persistSettings();});
 $('terraWeather').addEventListener('change',e=>{CFG.weather=e.target.value;terra.timer=0;persistSettings();});
 $('terraNeeds').addEventListener('change',e=>{CFG.needs=e.target.checked;persistSettings();});$('classicSurvival').onchange=e=>{CFG.classicSurvival=e.target.checked;persistSettings();syncSettingsUI();};
 function bind(id,key,fmt,after){
  $(id).addEventListener('input',e=>{
   CFG[key]=parseFloat(e.target.value);
   $(id+'v').textContent=fmt?fmt(CFG[key]):CFG[key];
   if(after)after();persistSettings();
  });
 }
 bind('sRD','rd',null,()=>{lastCCX=1e9;});
 bind('sFOV','fov',null,()=>{camera.fov=CFG.fov;camera.updateProjectionMatrix();layoutHand();});
 bind('sSens','sens',v=>v.toFixed(2));
 bind('sMus','mus',v=>Math.round(v*100)+'%',()=>{if(A.musG)A.musG.gain.value=CFG.mus*.55;});
 bind('sSfx','sfx',v=>Math.round(v*100)+'%',()=>{if(A.sfxG)A.sfxG.gain.value=CFG.sfx;});
 $('sPart').addEventListener('change',e=>{CFG.part=e.target.checked;persistSettings();});
 $('sClouds').addEventListener('change',e=>{CFG.clouds=e.target.checked;cloudGroup.visible=false;persistSettings();});
 $('sJump').addEventListener('change',e=>{CFG.autojump=e.target.checked;persistSettings();});
 $('titleMode').onchange=e=>{if(hardcore||$('newHardcore').checked)return;CFG.mode=e.target.value;applyMode();persistSettings();};$('newHardcore').onchange=()=>{if($('newHardcore').checked)$('titleMode').value='survival';};$('worldSlots').onchange=e=>selectSlotWorld(e.target.value);$('sMode').addEventListener('change',e=>{CFG.mode=e.target.value;applyMode();persistSettings();toast('Mode: '+CFG.mode,{icon:CFG.mode==='creative'?13:1});});
 $('sDay').addEventListener('change',e=>{CFG.dayLen=parseInt(e.target.value);persistSettings();});
 $('bReset').addEventListener('click',()=>{CFG=Object.assign({},CFG_DEF);enforceHardcore();syncSettingsUI();applyMode();cloudGroup.visible=false;
  if(A.musG)A.musG.gain.value=CFG.mus*.55;if(A.sfxG)A.sfxG.gain.value=CFG.sfx;
  camera.fov=CFG.fov;camera.updateProjectionMatrix();lastCCX=1e9;persistSettings();S.click();});
 $('bDone').addEventListener('click',closePanel);
 $('setX').addEventListener('click',closePanel);
}

/* ============================== SKY / LIGHTS ============================== */
const voxelDay={value:1};const terraTime={value:0},terra={food:100,water:100,energy:100,temp:18,weather:'clear',wet:0,timer:0,flash:0,needsTick:0,hud:0,map:0};let rainGeo,rainLines,rainArray,rainSeeds;
function initTerra(){
 const count=MOBILE?350:900;rainArray=new Float32Array(count*6);rainSeeds=Array.from({length:count},()=>[rnd()*40-20,rnd()*26,rnd()*40-20,rnd()]);rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArray,3).setUsage(THREE.DynamicDrawUsage));rainLines=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xc9e8fb,transparent:true,opacity:0,depthWrite:false}));rainLines.frustumCulled=false;scene.add(rainLines);rainLines.visible=false;
 $('eatBtn').onclick=e=>{e.stopPropagation();eatTerra();};$('drinkBtn').onclick=e=>{e.stopPropagation();drinkTerra();};
}
function applyTerraQuality(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,CFG.quality==='low'?1:CFG.quality==='high'?2:1.5));renderer.shadowMap.enabled=false;mcApply();for(const m of Object.values(mats))m.needsUpdate=true;}
const foodValues={apple:[4,2.4],bread:[5,6],carrot:[3,3.6],potato:[1,.6],baked_potato:[5,6],beetroot:[1,1.2],beetroot_soup:[6,7.2],melon_slice:[2,1.2],sweet_berries:[2,.4],glow_berries:[2,.4],beef:[3,1.8],cooked_beef:[8,12.8],porkchop:[3,1.8],cooked_porkchop:[8,12.8],chicken:[2,1.2],cooked_chicken:[6,7.2],mutton:[2,1.2],cooked_mutton:[6,9.6],rabbit:[3,1.8],cooked_rabbit:[5,6],cod:[2,.4],salmon:[2,.4],cooked_cod:[5,6],cooked_salmon:[6,9.6],golden_carrot:[6,14.4],golden_apple:[4,9.6],enchanted_golden_apple:[4,9.6],suspicious_stew:[6,7.2],honey_bottle:[6,1.2],rotten_flesh:[4,.8],cookie:[2,.4],pumpkin_pie:[8,4.8],dried_kelp:[1,.6]};
for(const [n,v] of Object.entries(foodValues)){const id=MC_IDS[n];if(id&&REG[id]?.item)REG[id].food=v[0]*5;}
function eatTerra(){if(ST!=='playing'||uiOpen||isSpectator())return;const held=hotbar[sel],id=REG[held].food&&inv[held]>0?held:[125,124,106,104,105].find(k=>inv[k]>0);if(!id){showHint('Find berries in foliage or cook meat.',3);return;}if(terra.food>=99){showHint('You are not hungry.',2);return;}takeItems([[id,1]]);const n=REG[id].mc,stats=foodValues[n]||[REG[id].food/5,REG[id].food*.12];terra.food=Math.min(100,terra.food+stats[0]*5);saturation=Math.min(terra.food,saturation+stats[1]*5);if(n==='golden_apple'||n==='enchanted_golden_apple')cmdEffects.regeneration={left:n==='golden_apple'?5:20,amp:1};if(n==='honey_bottle'){delete cmdEffects.poison;if(MC_IDS.glass_bottle)addItem(MC_IDS.glass_bottle,1,true);}S.craft();toast('Ate '+REG[id].name,{icon:id});}
function drinkTerra(){if(ST!=='playing'||uiOpen||isSpectator())return;const x=Math.floor(P.pos.x),y=Math.floor(P.pos.y),z=Math.floor(P.pos.z);let near=false;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-1;c<=1;c++)if(fluidKind(getBlock(x+a,y+c,z+b))==='water')near=true;if(!near&&terra.wet<.65){showHint('Get close to a river or lake to drink.',3);return;}terra.water=Math.min(100,terra.water+38);S.splash();showHint('Water replenished',2);}
function isFalling(id){return id===5||/^(red_sand|gravel|[a-z_]+_concrete_powder)$/.test(REG[id]?.mc||'');}
function queueFalling(x,y,z){if(horizonSand.length<2048&&!horizonSand.some(p=>p[0]===x&&p[1]===y&&p[2]===z))horizonSand.push([x,y,z]);}
function horizonTick(dt){cropTick(dt);circuitTick();fluidTick(dt);explosiveTick(dt);recoverDropTick(dt);if(contracts.day!==dayCount)contractList();jpIceTick(dt);if(CFG.spawnMobs&&!hardcoreDead&&CFG.classicSurvival===false)horizonCombat(dt);mcTick(dt);horizonTravel+=invulnerable()?0:Math.hypot(P.vel.x,P.vel.z)*dt;if(horizonTravel>=1){const n=Math.floor(horizonTravel);counters.walked+=n;horizonTravel-=n;}
 horizonSandT-=dt;if(horizonSandT<=0){horizonSandT=.12;for(let i=0,n=Math.min(16,horizonSand.length);i<n;i++){const [x,y,z]=horizonSand.shift();if(!fluidLoaded(x,y,z)||y<=MIN_Y+1)continue;const id=peekBlock(x,y,z);if(!isFalling(id))continue;const name=REG[id].mc||'';if(name.endsWith('_concrete_powder')&&fluidDirs.some(([a,b,c])=>fluidKind(peekBlock(x+a,y+b,z+c))==='water')){const solid=MC_IDS[name.replace(/_powder$/,'')];if(solid){setBlock(x,y,z,solid);continue;}}if(peekBlock(x,y-1,z)===0){setBlock(x,y,z,0);setBlock(x,y-1,z,id);}}}
 horizonUI-=dt;if(horizonUI<=0){horizonUI=.5;const season=['Spring','Summer','Autumn','Winter'][Math.floor((dayCount-1)/5)%4];const home=horizonHome?Math.round(Math.hypot(P.pos.x-horizonHome[0],P.pos.z-horizonHome[2]))+'m':'not set';$('horizonStatus').textContent=season+' · Day '+dayCount+'\nThreats nearby: '+horizonEnemies.length+'\nHome: '+home+' · J to mark';}}
function updateTerraNeeds(dt){if(CFG.difficulty==='peaceful'){terra.food=terra.water=terra.energy=100;saturation=100;exhaustion=0;return;}if(!CFG.needs||invulnerable()){terra.food=terra.water=terra.energy=100;return;}const moving=Math.hypot(P.vel.x,P.vel.z)>1;if(CFG.classicSurvival!==false){if(moving&&P.sprint)exhaust(Math.hypot(P.vel.x,P.vel.z)*dt*.1);if(P.inWater&&moving)exhaust(dt*.08);}else terra.food=Math.max(0,terra.food-dt*(P.sprint&&moving?.105:.027));terra.water=Math.max(0,terra.water-dt*(P.sprint&&moving?.18:.065)*(terra.temp>28?1.5:1));terra.energy=clamp(terra.energy+dt*(P.sprint&&moving?-8*(1-skillLevel("walked")*.025):(!moving?9:3)),0,100);if(CFG.classicSurvival!==false){terra.water=terra.energy=100;}terra.needsTick+=dt;if(terra.needsTick>4){terra.needsTick=0;if(terra.food<1||terra.water<1){if(CFG.classicSurvival===false||CFG.difficulty==='hard'||(CFG.difficulty==='normal'&&P.hp>1)||(CFG.difficulty==='easy'&&P.hp>10))damage(1,false);}if(CFG.classicSurvival===false&&terra.temp<0&&terra.wet>.5)damage(1,false);}}
function drawTerraMap(){const c=$('terraMap'),ctx=c.getContext('2d'),sz=118,scale=3;ctx.clearRect(0,0,sz,sz);const palette=['#7c965a','#3c673e','#c3ac73','#c2d6d8','#777e7c'];for(let x=0;x<sz;x+=4)for(let y=0;y<sz;y+=4){const xx=P.pos.x+(x-59)*scale/2,zz=P.pos.z+(y-59)*scale/2,inf=columnInfo(xx,zz);ctx.fillStyle=inf.h<WATER_Y?'#386e87':palette[inf.b];ctx.globalAlpha=.75+inf.h/230;ctx.fillRect(x,y,4,4);}ctx.globalAlpha=1;ctx.save();ctx.translate(59,59);ctx.rotate(-P.yaw);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.fillText('N',55,11);ctx.fillText('E',106,63);}
let roofAt=0,roofKey="",roofValue=false;function underRoof(){let x=Math.floor(P.pos.x),z=Math.floor(P.pos.z),y=Math.floor(P.pos.y+P.eye),k=x+","+y+","+z;const now=performance.now();if(k===roofKey&&now-roofAt<350)return roofValue;roofKey=k;roofAt=now;roofValue=false;const r=chunks.get(ckey(x>>4,z>>4));if(r)for(let a=y+1;a<=r.maxY;a++)if(isOpaque(peekBlock(x,a,z))){roofValue=true;break;}return roofValue;}
function updateTerra(dt,sim){terraTime.value=simT;skyU.cloudCover.value=CFG.clouds?1:0;cloudGroup.visible=false;
 if(sim&&cmdAdvanceWeather&&!cmdFrozen){terra.timer-=dt;if(terra.timer<=0){const biome=columnInfo(P.pos.x,P.pos.z).b;terra.weather=CFG.weather!=='auto'?CFG.weather:choice(biome===3?['clear','clear','snow']:['clear','clear','clear','rain','storm']);terra.timer=65+rnd()*120;}}
 const wet=terra.weather==='clear'?0:1;terra.wet=lerp(terra.wet,wet,Math.min(1,dt*.18));skyU.storm.value=terra.wet*(terra.weather==='storm'?1:.75);sunLight.intensity*=1-terra.wet*.68;hemi.intensity*=1-terra.wet*.22;if(ST==='playing'&&underRoof()){hemi.intensity=Math.max(.38,hemi.intensity*.48);sunLight.intensity*=.15;moonLight.intensity*=.18;sunSpr.visible=moonSpr.visible=sunGlowSpr.visible=starGroup.visible=false;}else{sunSpr.visible=moonSpr.visible=sunGlowSpr.visible=starGroup.visible=true;}
 if(!P.headWater){scene.fog.color.lerp(WEATHER_FOG,terra.wet*.48);scene.fog.far*=1-terra.wet*.45;scene.fog.near*=1-terra.wet*.55;}
 if(rainLines){rainLines.visible=terra.wet>.015&&CFG.part&&CFG.showWeather&&!underRoof();rainLines.material.opacity=terra.wet*.52;const snow=terra.weather==='snow',t=simT*(snow?1.6:17);if(rainLines.visible){for(let i=0;i<rainSeeds.length;i++){const q=rainSeeds[i],j=i*6;const yy=((q[1]-t*(.7+q[3]*.5))%26+26)%26-8;const xx=q[0]+Math.sin(simT*.7+q[3]*30)*(snow?1.2:.4);rainArray[j]=camera.position.x+xx;rainArray[j+1]=camera.position.y+yy;rainArray[j+2]=camera.position.z+q[2];rainArray[j+3]=rainArray[j]+(snow?.07:.14);rainArray[j+4]=rainArray[j+1]+(snow?.1:.8);rainArray[j+5]=rainArray[j+2]+.03;}rainGeo.attributes.position.needsUpdate=true;}}
 if(sim&&terra.weather==='storm'&&rnd()<dt*.055){terra.flash=.8;if(ST==='playing')aNoise(.6,{vol:.18,freq:170,ftype:'lowpass'});}terra.flash=Math.max(0,terra.flash-dt*3);$('terraFlash').style.opacity=terra.flash*.55;
 $('terraWater').style.opacity=P.headWater?.7:0;if(ST!=='playing')return;
 terra.hud-=dt;if(terra.hud<=0){terra.hud=.4;const inf=columnInfo(P.pos.x,P.pos.z),base=[19,17,32,-3,8][inf.b];terra.temp=Math.round(base+[2,9,-3,-10][Math.floor((dayCount-1)/5)%4]+Math.sin(worldT*Math.PI*2)*6-Math.max(0,P.pos.y-22)*.25-terra.wet*4);$('terraClimate').textContent=terra.weather[0].toUpperCase()+terra.weather.slice(1)+' · '+terra.temp+'°C · '+BIOME_NAMES[inf.b];for(const [key,field] of [['food','food'],['drink','water'],['energy','energy']]){$(key+'Bar').style.width=terra[field]+'%';$(key+'Val').textContent=Math.round(terra[field]);}$('terraCompass').textContent=facingName().toUpperCase()+'  ·  '+Math.floor(P.pos.x)+' / '+Math.floor(P.pos.y)+' / '+Math.floor(P.pos.z);}
 terra.map-=dt;if(terra.map<=0){terra.map=2;if(!$('terraMap').classList.contains('hidden'))drawTerraMap();}
}
const WEATHER_FOG=new THREE.Color(0x77878e);
const cTop=new THREE.Color(),cHor=new THREE.Color(),cTmp=new THREE.Color(),sunDir=V3(1,0,.35);
const DAY_TOP=new THREE.Color(.24,.56,.98),DAY_HOR=new THREE.Color(.67,.865,1),
 NIGHT_TOP=new THREE.Color(.012,.02,.06),NIGHT_HOR=new THREE.Color(.05,.07,.14),
 SET_TOP=new THREE.Color(.35,.28,.45),SET_HOR=new THREE.Color(.98,.55,.3);
function updateSky(){
 const ang=worldT*Math.PI*2,el=Math.sin(ang);
 const dl=cmdEffects.night_vision?Math.max(.7,smoothstep(-.08,.25,el)):smoothstep(-.08,.25,el);
 voxelDay.value=Math.min(1,Math.max(.19,dl)*CFG.brightness);const sunset=clamp(1-Math.abs(el)/.22,0,1);
 sunDir.set(Math.cos(ang),Math.sin(ang),.35).normalize();
 cTop.copy(NIGHT_TOP).lerp(DAY_TOP,dl).lerp(SET_TOP,sunset*.5);
 cHor.copy(NIGHT_HOR).lerp(DAY_HOR,dl).lerp(SET_HOR,sunset*.85);
 skyU.top.value.copy(cTop);skyU.hor.value.copy(cHor);
 skyU.sunDir.value.copy(sunDir);
 skyU.sunCol.value.setRGB(1,lerp(.55,.9,dl),lerp(.25,.7,dl));
 skyU.glow.value=.4+dl*.8+sunset*.8;
 skyMesh.position.copy(camera.position);
 starGroup.position.copy(camera.position);
 starGroup.rotation.z=ang*.5;
 starMat.opacity=(1-dl)*.9;
 sunSpr.position.copy(camera.position).addScaledVector(sunDir,450);
 sunGlowSpr.position.copy(sunSpr.position);
 sunGlowSpr.material.opacity=.42+sunset*.48;
 moonSpr.position.copy(camera.position).addScaledVector(sunDir,-450);
 moonSpr.material.opacity=1-dl*.85;
 const uw=P.headWater&&ST==='playing';
 if(uw){scene.fog.color.setRGB(.06,.2,.42);scene.fog.near=2;scene.fog.far=22;}
 else{scene.fog.color.copy(cHor);scene.fog.near=CFG.rd*16*(CFG.jpFog!==false?.60:.82);scene.fog.far=CFG.rd*16*.98;}
 renderer.setClearColor(scene.fog.color);
 if(A.lp)A.lp.frequency.setTargetAtTime(uw?700:18000,A.ctx.currentTime,.1);
 $('waterFx').style.opacity=uw?1:0;
 hemi.intensity=CFG.jpClassic!==false?.48+.48*dl:.32+.55*dl;
 hemi.color.setRGB(lerp(.25,.75,dl),lerp(.3,.85,dl),lerp(.5,1,dl));
 sunLight.intensity=1.1*dl;
 sunLight.color.setRGB(1,lerp(.55,.95,dl-sunset*.3),lerp(.3,.82,dl-sunset*.45));
 sunLight.position.copy(P.pos).addScaledVector(sunDir,100);
 sunLight.target.position.copy(P.pos);
 moonLight.intensity=.2*(1-dl);
 moonLight.position.copy(P.pos).addScaledVector(sunDir,-100);
 moonLight.target.position.copy(P.pos);
 // clouds tint
 cloudMat.color.setRGB(lerp(.14,1,dl)+sunset*.2,lerp(.16,1,dl)+sunset*.05,lerp(.28,1,dl));
 cloudMat.opacity=.55+dl*.2;
 return el;
}
let camMode=0,playerAvatar=null;
function ensurePlayerAvatar(){
 if(playerAvatar)return playerAvatar;
 const g=new THREE.Group();
 const torso=horizonBox(.5,.72,.26,0x2c878b);torso.position.y=1.08;g.add(torso);
 const head=horizonBox(.46,.46,.46,0xc2916f);head.position.y=1.67;g.add(head);
 for(const sx of [-.1,.1]){const eye=horizonBox(.07,.055,.02,0x233863);eye.position.set(sx,1.69,-.235);g.add(eye);}
 const legL=horizonBox(.22,.68,.24,0x344675);legL.position.set(-.13,.36,0);g.add(legL);
 const legR=horizonBox(.22,.68,.24,0x344675);legR.position.set(.13,.36,0);g.add(legR);
 const armL=horizonBox(.2,.68,.22,0xc2916f);armL.position.set(-.36,1.06,0);g.add(armL);
 const armR=horizonBox(.2,.68,.22,0xc2916f);armR.position.set(.36,1.06,0);g.add(armR);
 g.userData={head,legL,legR,armL,armR};
 scene.add(g);playerAvatar=g;return g;
}
function updateTorches(){
 const em=[];
 for(const r of chunks.values()){
  if(!r.built||!r.emitters.length)continue;
  for(let i=0;i<r.emitters.length;i+=4){
   const x=r.emitters[i],y=r.emitters[i+1],z=r.emitters[i+2],li=r.emitters[i+3];
   const dx=x-P.pos.x,dy=y-P.pos.y,dz=z-P.pos.z,d=dx*dx+dy*dy+dz*dz;
   if(d<900)em.push({x,y,z,li,d});
  }
 }
 const heldR=REG[hotbar[sel]];
 if(ST==='playing'&&heldR&&heldR.light>0&&(CFG.mode==='creative'||inv[hotbar[sel]]>0)){
  em.push({x:P.pos.x-.5,y:P.pos.y+.6,z:P.pos.z-.5,li:heldR.light,d:0});
 }
 em.sort((a,b)=>a.d-b.d);
 for(let i=0;i<torchLights.length;i++){
  const l=torchLights[i];
  if(i<em.length){const e=em[i];
   l.position.set(e.x+.5,e.y+.7,e.z+.5);
   l.intensity=(e.li>=14?1.35:1.05)*(1+Math.sin(simT*9+e.x)*.07);
  }else l.intensity=0;
 }
}

/* ============================== EVENTS ============================== */
function wireEvents(){$('stationClose').onclick=closePanel;$('moveLayout').onchange=e=>{CFG.moveLayout=e.target.value;for(const k in keys)delete keys[k];persistSettings();}; $('allowCheats').onchange=e=>{CFG.allowCheats=e.target.checked;persistSettings();};
 const canvas=$('c');
 $('dragOption').hidden=TOUCH;
 try{$('dragAim').checked=window.OrbitStorage.getItem('nexus.dragAim')==='yes'}catch{}
 $('dragAim').onchange=()=>{try{window.OrbitStorage.setItem('nexus.dragAim',$('dragAim').checked?'yes':'no')}catch{}};
 document.addEventListener('pointerlockchange',()=>{
  locked=document.pointerLockElement===canvas;
  if(locked&&(ST==='dead'||uiOpen)){exitLock();return;}
  if(!locked&&ST==='playing'&&!uiOpen&&!TOUCH&&!fallbackLook)openPause();
 });
 document.addEventListener('pointerlockerror',()=>{if(!TOUCH&&!fallbackLook)showHint('Click the game screen to capture mouse · Esc to release',4);});
 canvas.addEventListener('mousedown',e=>{
  if(ST!=='playing'||uiOpen)return;
  if(isSpectator()&&e.button!==2)return;
  aInit();aResume();
  if(!locked&&!TOUCH&&!fallbackLook){requestLock();return;}
  if(e.button===0){
   const o=eyePos(),d=lookDir();
   if(bonkAt(o,d)){bonkCd=.4;swingT=.28;return;}
   miningHeld=true;crCreativeT=0;
  }else if(e.button===1){
   e.preventDefault();
   const o=eyePos(),d=lookDir();
   const hit=raycastVoxel(o,d,CFG.mode==='creative'?5:4.5);
   if(hit){const id=cropByID.get(hit.id)?.seed||REG[hit.id]?.baseState||hit.id;if(REG[id]&&!REG[id].hidden&&(CFG.mode==='creative'||inv[id]>0)){const slot=hotbar.indexOf(id);if(slot>=0)selectSlot(slot);else{hotbar[sel]=id;updateHotbarDOM();showItemName(REG[id].name);}S.click();}}
  }else if(e.button===2){
   if(fallbackLook){dragLook={x:e.clientX,y:e.clientY,moved:0};}
   else{tryPlace();placeHeld=true;placeT=.25;}
  }
 });
 document.addEventListener('mouseup',e=>{
  if(e.button===0){miningHeld=false;swingHold=false;}
  if(e.button===2){
   placeHeld=false;
   if(dragLook){if(dragLook.moved<6)tryPlace();dragLook=null;}
  }
 });
 document.addEventListener('mousemove',e=>{
  if(locked&&ST==='playing'&&!uiOpen)applyLook(e.movementX||0,e.movementY||0);
  else if(dragLook){const dx=e.clientX-dragLook.x,dy=e.clientY-dragLook.y;
   dragLook.x=e.clientX;dragLook.y=e.clientY;dragLook.moved+=Math.abs(dx)+Math.abs(dy);
   applyLook(dx,dy);}
 });
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(ST==='playing'&&!uiOpen){if(isSpectator()){spectatorSpeed=clamp(spectatorSpeed*(e.deltaY>0?.8:1.25),.2,5);showHint('Flight speed ×'+spectatorSpeed.toFixed(2),2);}else selectSlot(sel+(e.deltaY>0?1:-1));}
 },{passive:false});
 document.addEventListener('contextmenu',e=>{if(ST==='playing'||e.target===canvas)e.preventDefault();});
 document.addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA')){
   if(e.code==='Enter'&&e.target.id==='seedIn')newWorldFromInput();
   return;
  }
  keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','F3','F4'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  aInit();aResume();
  if(e.code==='Escape'){
   if(currentPanel)closePanel();
   else if(ST==='playing'&&(fallbackLook||TOUCH))openPause();
   else if(ST==='paused')resumeGame();
   return;
  }
  if(e.code==='KeyM'){setMute(!A.muted);return;}
  if(e.code==='F1'&&ST==='playing'&&!uiOpen){e.preventDefault();CFG.showHud=!CFG.showHud;mcApply();return;}
  if(e.code==='F3'){$('debug').classList.toggle('hidden');return;}
  if(e.code==='F5'&&ST==='playing'&&!uiOpen){e.preventDefault();camMode=(camMode+1)%3;showHint(['First Person','Third Person Back','Third Person Front'][camMode],1.5);return;}
  if(ST==='playing'&&!uiOpen){
   if(!e.repeat&&['Comma','Period','Semicolon'].includes(e.code)){markUpdate({Comma:'save',Period:'next',Semicolon:'remove'}[e.code]);return}
   if(e.code==='KeyO'&&e.shiftKey&&!e.repeat){beginTrek();return}
   if(e.code==='KeyO'&&!e.repeat){toggleRace();return}
   if(e.code==='KeyN'&&CFG.mode==='survival'&&activeInput()&&!e.repeat){
    const hit=raycastVoxel(eyePos(),lookDir(),4.5);
    if(!hit)return showHint('Aim at a block first',1.5);
    const cls=REG[hit.id].cls,kind=cls==='sand'?'grass':cls;
    const best=Object.keys(inv).map(Number).filter(id=>inv[id]>0&&REG[id]?.tool===kind&&kind).sort((a,b)=>(REG[b].tier||0)-(REG[a].tier||0)||(REG[b].power||1)-(REG[a].power||1))[0];
    if(!best)return showHint('No matching tool in your inventory',1.5);
    const slot=hotbar.indexOf(best);if(slot<0)hotbar[sel]=best;selectSlot(slot<0?sel:slot);return;
   }
   if(CFG.mode==='creative'&&!e.repeat&&activeInput()){
    if(e.code==='KeyV'){fillV(raycastVoxel(eyePos(),lookDir(),5));return}
    if(e.code==='KeyX'){undoV();return}
   }
   if(CFG.mode==='survival'&&e.code==='KeyV'&&!e.repeat&&activeInput()){
    const tid=MC_IDS.torch||13;
    if(inv[tid]>0){
     const hit=raycastVoxel(eyePos(),lookDir(),4.5);
     if(hit&&(hit.nx||hit.ny||hit.nz)){const tx=hit.x+hit.nx,ty=hit.y+hit.ny,tz=hit.z+hit.nz;if(getBlock(tx,ty,tz)===0&&setBlock(tx,ty,tz,tid)){takeItems([[tid,1]]);S.place('wood');}}
    }else showHint('No torches in inventory',1.5);
    return;
   }
   if(e.code==='Slash'||e.code==='KeyY'){e.preventDefault();openPanel('commands');return;}
   if(e.code==='F4'){e.preventDefault();if(hardcore){showHint('Hardcore mode is locked',2);return;}CFG.mode=MODES[(MODES.indexOf(CFG.mode)+1)%4];applyMode();persistSettings();showHint('Mode: '+CFG.mode,2);return;}if(e.code==='KeyT'){openPanel('travel');return;}if(e.code==='KeyJ'&&CFG.moveLayout!=='ijkl'){horizonHome=[P.pos.x,P.pos.y,P.pos.z];showHint("Home waypoint marked",3);return;}if(e.code==='KeyR'){eatTerra();return;}if(e.code==='KeyG'){drinkTerra();return;}if(e.code==='KeyK'&&CFG.moveLayout!=='ijkl'){$('terraMap').classList.toggle('hidden');return;}
   if(e.code.startsWith('Digit')){const n=parseInt(e.code[5]);if(n>=1&&n<=9)selectSlot(n-1);}
   const fwdKey=CFG.moveLayout==='zqsd'?'KeyZ':CFG.moveLayout==='ijkl'?'KeyI':'KeyW';if(e.code===fwdKey){const nt=performance.now();if(nt-lastFwd<280)sprintLatch=true;lastFwd=nt;}if(e.code==='Space'){
    if(P.glide){boostGlide();return;}
    P.jumpBuf=.12;
    const t=performance.now();
    if(t-lastSpace<300&&(!P.inWater||P.fly)){
     if(CFG.mode==='creative'){P.fly=!P.fly;P.vel.y=0;toast(P.fly?'Flight enabled':'Flight disabled',{icon:26});
      syncWaterTouch();}
     else showHint('Flight is Creative-only — switch mode in Settings',4);
    }
    lastSpace=t;
   }
   if(e.code==='KeyB'){openPanel('arcade');return;}if(e.code==='KeyU'){openPanel('workshop');return;}
   if(e.code==='KeyF'){
    if(CFG.mode==='creative'){P.fly=!P.fly;P.vel.y=0;toast(P.fly?'Flight enabled':'Flight disabled',{icon:26});
     syncWaterTouch();}
    else showHint('Flight is Creative-only — switch mode in Settings',4);
   }
  }
  if(ST==='playing'){
   if(e.code==='KeyE'&&!isSpectator()){if(currentPanel==='inv')closePanel();else if(!currentPanel)openPanel('inv');}
   if((e.code==='KeyQ'&&CFG.moveLayout!=='zqsd'||e.code==='KeyDelete')&&!uiOpen&&!currentPanel){e.preventDefault();dropHeldItem(e.ctrlKey||e.shiftKey);return;}
   if(e.code==='KeyL'&&CFG.moveLayout!=='ijkl'){if(currentPanel==='quests')closePanel();else if(!currentPanel)openPanel('quests');}
   if(e.code==='KeyH'){if(currentPanel==='help')closePanel();else if(!currentPanel)openPanel('help');}
  }
 });
 document.addEventListener('keyup',e=>{keys[e.code]=false;});
 window.addEventListener('blur',()=>{if(ST==='playing'&&!uiOpen&&!TOUCH)openPause();for(const k in keys)keys[k]=false;miningHeld=false;placeHeld=false;tJumpHeld=tUpHeld=tDownHeld=tCrawlHeld=false;joyX=joyY=joyMag=0;sprintLatch=false;for(const id of ['tJump','tUp','tDown','tMine','tPlace','tCrawl'])$(id).classList.remove('on');});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ST==='playing'&&!uiOpen)openPause();else if(ST==='playing'||ST==='paused')saveGame(false);}});window.addEventListener('pagehide',()=>{if(ST==='playing'||ST==='paused')saveGame(false);});
 window.addEventListener('resize',()=>{
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();layoutHand();
 });
 window.addEventListener('beforeunload',()=>{if(ST==='playing'||ST==='paused')saveGame(false);});
 // buttons
 $('bPlay').addEventListener('click',()=>{S.click();startPlay();});
 bindArcade();bindWorkshop();cmdBind();
 $('bNew').addEventListener('click',newWorldFromInput);$('copySeed').onclick=async()=>{try{await navigator.clipboard.writeText(seedStr);$('seedStatus').textContent='Copied: '+seedStr;}catch(e){$('seedIn').value=seedStr;$('seedIn').focus();$('seedIn').select();$('seedStatus').textContent='Select and copy the seed shown above.';}};
 $('bDice').addEventListener('click',()=>{$('seedIn').value=randomSeed64();$('seedStatus').textContent='Random 64-bit seed selected. Click New World to generate.';S.click();});
 $('bHow').addEventListener('click',()=>openPanel('help'));
 $('bSet').addEventListener('click',()=>openPanel('settings'));
 $('bResume').addEventListener('click',()=>{S.click();resumeGame();});
 $('bPHow').addEventListener('click',()=>openPanel('help'));
 $('bPSet').addEventListener('click',()=>openPanel('settings'));$('bTravel').onclick=()=>openPanel('travel');$('travelX').onclick=closePanel;$('quickMode').onchange=e=>{CFG.mode=e.target.value;applyMode();persistSettings();};$('travelGo').onclick=()=>travelTo(Number($('travelXCoord').value),Number($('travelZCoord').value));$('travelSpawn').onclick=()=>travelTo(spawnV.x,spawnV.z);$('travelRandom').onclick=()=>{$('travelXCoord').value=Math.floor((rnd()-.5)*2*(WORLD_BORDER-64));$('travelZCoord').value=Math.floor((rnd()-.5)*2*(WORLD_BORDER-64));};$('relayStart').onclick=startRelay;$('travelHome').onclick=()=>{if(horizonHome)travelTo(horizonHome[0],horizonHome[2]);else $('travelMessage').textContent='Mark a home with J first.';};
 $('bQuit').addEventListener('click',()=>{S.click();quitToTitle();toast('World saved ✓',{icon:9});});
 $('bRespawn').addEventListener('click',()=>{S.click();respawn();});
 $('bDQuit').addEventListener('click',()=>{S.click();saveGame(false);quitToTitle();});
 $('invX').addEventListener('click',closePanel);
 $('qX').addEventListener('click',closePanel);
 $('helpX').addEventListener('click',closePanel);
 $('bSnd').addEventListener('click',()=>{aInit();aResume();setMute(!A.muted);S.click();});
 $('bFull').addEventListener('click',()=>{
  S.click();
  if(!document.fullscreenElement){if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});}
  else document.exitFullscreen();
 });
 if(!document.documentElement.requestFullscreen)$('bFull').classList.add('hidden');
 $('bHelp').addEventListener('click',()=>{if(ST==='playing')openPanel('help');});
 $('bPause').addEventListener('click',()=>{if(ST==='playing')openPause();});
 $('tracker').addEventListener('click',()=>{if(ST==='playing'&&!uiOpen)openPanel('quests');});
 // touch
 if(TOUCH){
  const joy=$('joy'),thumb=$('joyThumb');let joyId=null,jcx=0,jcy=0;
  joy.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();aInit();aResume();
   const t=e.changedTouches[0];joyId=t.identifier;
   const r=joy.getBoundingClientRect();jcx=r.left+r.width/2;jcy=r.top+r.height/2;},{passive:false});
  joy.addEventListener('touchmove',e=>{e.preventDefault();e.stopPropagation();
   for(const t of e.changedTouches){if(t.identifier!==joyId)continue;
    let dx=t.clientX-jcx,dy=t.clientY-jcy;
    const m=Math.hypot(dx,dy),max=48;
    if(m>max){dx*=max/m;dy*=max/m;}
    thumb.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
    joyX=dx/max;joyY=dy/max;joyMag=Math.min(1,m/max);}},{passive:false});
  function joyEnd(e){for(const t of e.changedTouches){if(t.identifier!==joyId)continue;
   joyId=null;joyX=0;joyY=0;joyMag=0;thumb.style.transform='translate(-50%,-50%)';}}
  joy.addEventListener('touchend',joyEnd);joy.addEventListener('touchcancel',joyEnd);
  canvas.addEventListener('touchstart',e=>{e.preventDefault();aInit();aResume();
   if(ST!=='playing'||uiOpen)return;
   if(!touchLook){const t=e.changedTouches[0];touchLook={id:t.identifier,x:t.clientX,y:t.clientY};}},{passive:false});
  canvas.addEventListener('touchmove',e=>{e.preventDefault();
   if(!touchLook)return;
   for(const t of e.changedTouches){if(t.identifier!==touchLook.id)continue;
    applyLook(t.clientX-touchLook.x,t.clientY-touchLook.y);
    touchLook.x=t.clientX;touchLook.y=t.clientY;}},{passive:false});
  function lookEnd(e){if(!touchLook)return;for(const t of e.changedTouches)if(t.identifier===touchLook.id)touchLook=null;}
  canvas.addEventListener('touchend',lookEnd);canvas.addEventListener('touchcancel',lookEnd);
  function tbtn(id,down,up){
   const el=$(id);
   el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();aInit();aResume();el.classList.add('on');down();},{passive:false});
   el.addEventListener('touchend',e=>{e.preventDefault();el.classList.remove('on');if(up)up();},{passive:false});
   el.addEventListener('touchcancel',()=>{el.classList.remove('on');if(up)up();});
  }
  let lastTJump=0;
  tbtn('tJump',()=>{if(P.glide){boostGlide();return;}tJumpHeld=true;P.jumpBuf=.12;
   const t=performance.now();
   if(t-lastTJump<320&&CFG.mode==='creative'&&(!P.inWater||P.fly)){P.fly=!P.fly;P.vel.y=0;
    syncWaterTouch();}
   lastTJump=t;},()=>{tJumpHeld=false;});
  tbtn('tMine',()=>{const o=eyePos(),d=lookDir();
   if(bonkAt(o,d)){bonkCd=.4;swingT=.28;return;}miningHeld=true;crCreativeT=0;},()=>{miningHeld=false;swingHold=false;});
  tbtn('tPlace',()=>{tryPlace();placeHeld=true;placeT=.25;},()=>{placeHeld=false;});
  tbtn('tUp',()=>{tUpHeld=true;},()=>{tUpHeld=false;});
  tbtn('tDown',()=>{tDownHeld=true;},()=>{tDownHeld=false;});
  tbtn('tCrawl',()=>{tCrawlHeld=true;},()=>{tCrawlHeld=false;});
  tbtn('tInv',()=>{if(currentPanel==='inv')closePanel();else if(!currentPanel)openPanel('inv');});
 }
 bindSettings();
}

/* ============================== MAIN LOOP ============================== */
let lastT=performance.now(),panoramaA=0,debugT=0,clockT=0;
function loop(now){
 requestAnimationFrame(loop);
 let realDt=Math.max(0,(now-lastT)/1000),dt=Math.min(realDt,.05);lastT=now;
 fpsN++;fpsT+=realDt;
 if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsN=0;fpsT=0;
  if(fps<28&&CFG.rd>2&&ST==='playing'&&performance.now()-playStarted>12000&&!perfWarned){perfWarned=true;toast('Lower render distance for more FPS',{icon:3,dur:5000});}}
 const sim=(ST==='playing'&&!uiOpen||ST==='title'&&!currentPanel);
 arcTick(dt);
 if(sim){
  const rate=ST==='title'?.25:1;
  if(cmdAdvanceTime&&!cmdFrozen)worldT+=dt/CFG.dayLen*rate;
  if(worldT>=1){worldT-=1;dayCount++;}
  simT+=dt;
 }
 // night tracking
 const el=Math.sin(worldT*Math.PI*2);
 if(ST==='playing'){
  if(prevElev>=-.06&&el<-.06){nightActive=true;diedThisNight=false;}
  if(prevElev<=.06&&el>.06&&nightActive){nightActive=false;
   if(!diedThisNight){counters.nights++;bumpQuest();toast('You survived the night! 🌅',{icon:13,gold:true});}}
 }
 prevElev=el;
 trailTick();gateTick();markUpdate();walkTrek();if(ST!=='playing'){workLight.intensity=0;outlineV.visible=false;}
 if(ST==='title'){if(playerAvatar)playerAvatar.visible=false;
  panoramaA+=dt*.05;
  const cx=worldReady?P.pos.x:spawnV?spawnV.x:0,cz=worldReady?P.pos.z:spawnV?spawnV.z:0,cy=worldReady?Math.max(P.pos.y,columnInfo(P.pos.x,P.pos.z).h+2):spawnV?spawnV.y:24;
  const camX=cx+Math.cos(panoramaA)*28,camZ=cz+Math.sin(panoramaA)*28;camera.position.set(camX,Math.max(cy+20,columnInfo(camX,camZ).h+13)+Math.sin(simT*.1)*2,camZ);
  camera.lookAt(cx,cy+2,cz);
  if(terrainProfile===8&&Math.abs(cx-8)<24&&Math.abs(cz-5)<28){
   camera.position.set(16+Math.sin(panoramaA)*1.6,73+Math.sin(panoramaA)*.6,21);
   camera.lookAt(innerWidth>760?-1:8,70.5,1);
  }
  if(worldReady)streamChunks(Math.floor(cx)>>4,Math.floor(cz)>>4,2);
  updateCritters(dt);
  critT-=dt;
  if(critT<=0&&worldReady){critT=3;
   if(CFG.classicSurvival===false&&CFG.spawnMobs&&critters.length<(MOBILE?4:6)){const a=rnd()*Math.PI*2,r=10+rnd()*22;
    const x=Math.floor(cx+Math.cos(a)*r),z=Math.floor(cz+Math.sin(a)*r);
    const inf=columnInfo(x,z);
    if(inf.h>WATER_Y+1&&(inf.b===0||inf.b===1))spawnCritter(x+.5,z+.5);}}
 }
 if(ST==='playing'){
  if(!uiOpen&&!cmdFrozen){updatePlayer(dt);relayTick(dt);forestTick(dt);updateTerraNeeds(dt);horizonTick(dt);trialTick(dt);cmdTick(dt);}
  else{P.vel.x*=.8;P.vel.z*=.8;}
  updateMining(dt);
  streamChunks(Math.floor(P.pos.x)>>4,Math.floor(P.pos.z)>>4,CFG.rd>6?2:1);
  updateCritters(dt);
  critT-=dt;
  if(critT<=0){critT=3;
   if(CFG.classicSurvival===false&&CFG.spawnMobs&&critters.length<(MOBILE?4:6)&&el>0){const a=rnd()*Math.PI*2,r=12+rnd()*24;
    const x=Math.floor(P.pos.x+Math.cos(a)*r),z=Math.floor(P.pos.z+Math.sin(a)*r);
    const inf=columnInfo(x,z);
    if(inf.h>WATER_Y+1&&(inf.b===0||inf.b===1))spawnCritter(x+.5,z+.5);}}
  updateOrbs(dt);
  // camera
  shakeT=Math.max(0,shakeT-dt);
  const shk=shakeT>0?shakeT*.14:0;
  const bobY=CFG.bob?Math.sin(P.bobT*2)*.045*P.bobAmt:0,bobX=CFG.bob?Math.cos(P.bobT)*.03*P.bobAmt:0;
  const av=ensurePlayerAvatar();
  av.visible=(camMode!==0);
  if(av.visible){
   av.position.set(P.pos.x,P.pos.y,P.pos.z);av.rotation.set(0,P.yaw,0,'YXZ');av.scale.set(1,P.sneak?.83:1,1);
   if(P.height<1){av.rotation.x=-Math.PI/2;av.position.y+=.3;av.position.x+=Math.sin(P.yaw)*.65;av.position.z+=Math.cos(P.yaw)*.65;}
   const u=av.userData,sw=P.height<1?Math.sin(P.stroke)*.45:P.climb?Math.sin(P.stroke)*.8:Math.sin(P.bobT*2)*P.bobAmt*.65;
   u.head.rotation.x=P.pitch*.8;u.legL.rotation.x=sw;u.legR.rotation.x=-sw;
   u.armL.rotation.x=P.glide?-1.5:P.swimPose?-1.4-sw:-sw*.8;u.armR.rotation.x=P.glide?-1.5:P.swimPose?-1.4+sw:swingT>0?-Math.sin(swingT/.28*Math.PI)*1.1:sw*.8;
  }
  if(camMode===0){
   camera.position.set(P.pos.x+bobX+(rnd()-.5)*shk,P.pos.y+P.eye+bobY+(rnd()-.5)*shk,P.pos.z+(rnd()-.5)*shk);
   camera.rotation.y=P.yaw;camera.rotation.x=P.pitch;
   const strafe=clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+joyX,-1,1);
   camera.rotation.z=-strafe*.012+(rnd()-.5)*shk*.5;
  }else{
   const ep=eyePos(),ld=lookDir(),back=camMode===1?-1:1,dist=4.2;
   const ray=raycastVoxel(ep,ld.clone().multiplyScalar(back),dist);
   const d2=ray?Math.max(.5,ray.t-.35):dist;
   camera.position.set(ep.x+ld.x*back*d2,ep.y+ld.y*back*d2+.18,ep.z+ld.z*back*d2);
   camera.lookAt(ep);
  }
  const atkBar=$('atkBar'),atkFill=$('atkFill');
  if(atkBar&&atkFill){
   const per=meleePeriod(),elAtk=simT-lastMelee;
   if(CFG.mode!=='creative'&&elAtk>=0&&elAtk<per){atkBar.classList.remove('hidden');atkFill.style.width=Math.min(100,(elAtk/per)*100)+'%';}
   else atkBar.classList.add('hidden');
  }
  // HUD timers
  hudT-=dt;
  if(hudT<=0){hudT=.25;updateHearts();updateAir();}
  clockT-=dt;if(clockT<=0){clockT=1;updateClockHUD();}
  questT-=dt;if(questT<=0){questT=.5;if(!invulnerable()){if(CFG.mode==='survival'){counters.altitude=Math.max(counters.altitude||0,Math.floor(P.pos.y));counters.depthReached=Math.max(counters.depthReached||0,-Math.floor(P.pos.y));}checkQuests();}updateTracker();}
  debugT-=dt;if(debugT<=0){debugT=.25;if(!$('debug').classList.contains('hidden'))updateDebug();}
  autosaveT+=dt;if(cmdSave&&autosaveT>CFG.autosave){autosaveT=0;saveGame(false);}
  torchT+=dt;if(torchT>.4){torchT=0;updateTorches();}
  // celebration
  for(let i=celebration.length-1;i>=0;i--){const f=celebration[i];f.t-=dt;
   if(f.t<=0){spawnBurst(f.x,f.y,f.z,f.col,40,1.4,4);S.firework();celebration.splice(i,1);}}
 }
 if(ST==='dead'){
  deathT=Math.min(1,deathT+dt*1.4);
  camera.position.set(P.pos.x,P.pos.y+lerp(P.eye,.35,deathT),P.pos.z);
  camera.rotation.y=P.yaw;camera.rotation.x=P.pitch;camera.rotation.z=deathT*1.35;
  crackMesh.visible=false;highlight.visible=false;
 }
 if(ST==='paused'){crackMesh.visible=false;highlight.visible=false;}
 // hurt flash
 hurtFlash=Math.max(0,hurtFlash-dt*2.2);
 const lowHp=P.hp<=6&&ST==='playing'&&CFG.mode!=='creative'?.25+Math.sin(simT*4)*.1:0;
 $('hurtFx').style.opacity=Math.max(hurtFlash*.9,lowHp);
 // ambience & world visuals
 updateSky();updateTerra(dt,sim);hemi.intensity*=CFG.brightness;sunLight.intensity*=CFG.brightness;if(!CFG.fog&&!P.headWater){scene.fog.near=800;scene.fog.far=900;}
 if(ST!=='paused'){
  waterTex.offset.x=(simT*.03)%1;waterTex.offset.y=(simT*.04)%1;
  mats.water.opacity=clamp(CFG.waterOpacity+Math.sin(simT*1.3)*.04,0,1);
  for(const c of clouds){
   c.position.x+=c.userData.vx*dt;
   const ax=ST==='title'?(spawnV?spawnV.x:0):P.pos.x,az=ST==='title'?(spawnV?spawnV.z:0):P.pos.z;
   if(c.position.x>ax+300)c.position.x-=600;if(c.position.x<ax-300)c.position.x+=600;
   if(c.position.z>az+300)c.position.z-=600;if(c.position.z<az-300)c.position.z+=600;
  }
  updateParticles(dt);
 }
 if(ST==='title'||ST==='paused'){torchT+=dt;if(torchT>.6){torchT=0;updateTorches();}}
 updateHand(dt);
 musicTick(el<-.06);
 if(!CFG.fpsCap||now-mcFrame>=1000/CFG.fpsCap-1){mcFrame=now;renderer.render(scene,camera);}
}

/* ============================== ARCADE & EXPEDITIONS ============================== */
const arcCatalog=[
 ['target','Skeleton Archery','Hit moving targets before the clock runs out.','30 seconds'],
 ['memory','Enchantment Memory','Match eight pairs of enchanted symbols.','Match all pairs'],
 ['mines','Deep Mine','Uncover safe blocks without hitting buried TNT.','8×8 minefield'],
 ['fish','Fishing Tournament','Reel in when the moving marker reaches the green zone.','12 casts'],
 ['parkour','Block Runner','Jump across gaps in a scrolling block course.','Endless'],
 ['reaction','Redstone Reaction','Wait for the lamp to turn green, then click.','5 rounds'],
 ['ore','Ore Rush','Click the requested ore in a shuffled grid.','30 seconds'],
 ['maze','Stronghold Maze','Find the exit using arrows, WASD or touch controls.','Procedural maze']
];
const trialCatalog=[['mined','Miner sprint',25,90],['log','Timber rush',12,90],['stone','Stone collector',20,120],['walked','Expedition',350,180],['placed','Builder trial',30,120],['crafts','Crafting sprint',8,150],['hunters','Night patrol',3,180],['diamond','Diamond hunt',1,300]];
let arcProfile={points:0,best:{},plays:{},trials:{}};try{const d=JSON.parse(window.OrbitStorage.getItem(accountScope('voxelcraft.arcade.v1'))||'null');if(d&&typeof d==='object')arcProfile={points:Math.max(0,Number(d.points)||0),best:d.best||{},plays:d.plays||{},trials:d.trials||{}};}catch(e){}
let arc=null,activeTrial=null,worldPins=[];
function arcSave(){try{window.OrbitStorage.setItem(accountScope('voxelcraft.arcade.v1'),JSON.stringify(arcProfile));}catch(e){}}
function arcNode(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function arcButton(parent,text,fn,primary=false){const e=arcNode('button','mcbtn'+(primary?' primary':''),text);e.onclick=fn;parent.append(e);return e;}
function arcStop(){arc=null;}
function arcHub(tab){arcStop();const root=$('arcContent');root.replaceChildren();const head=arcNode('div','arcNotice',`Arcade XP ${arcProfile.points.toLocaleString()} · Rank ${1+Math.floor(Math.sqrt(arcProfile.points/60))} · ${Object.keys(arcProfile.best).length}/${arcCatalog.length} games scored`);root.append(head);
 if(tab==='games'){const p=arcNode('p','tip','Eight independent minigames. Scores are saved on this device; no survival inventory rewards.');root.append(p);const cards=arcNode('div','arcCards');for(const [id,name,desc,tag] of arcCatalog){const c=arcNode('div','arcCard');c.append(arcNode('h3','',name),arcNode('p','',desc),arcNode('div','arcMeta',`${tag} · Best: ${arcProfile.best[id]||0} · Plays: ${arcProfile.plays[id]||0}`));arcButton(c,'Play',()=>arcStart(id),true);cards.append(c);}root.append(cards);return;}
 if(tab==='trials'){root.append(arcNode('p','tip','Challenges take place in your real survival world, using the resources you collect yourself. Open this panel to pause the trial timer.'));if(activeTrial){const a=activeTrial;root.append(arcNode('div','arcNotice',`${a.name}: ${Math.min(a.target,(counters[a.key]||0)-a.start)}/${a.target} · ${Math.ceil(a.left)}s`));arcButton(root,'Cancel active trial',()=>{cancelTrial('Trial cancelled');arcHub('trials');});}const cards=arcNode('div','arcCards');for(const [key,name,target,seconds] of trialCatalog){const c=arcNode('div','arcCard');c.append(arcNode('h3','',name),arcNode('p','',`${target} ${key==='walked'?'blocks travelled':key==='crafts'?'crafts':key==='hunters'?'hostile mobs':key==='placed'?'blocks placed':key==='mined'?'blocks mined':key==='log'?'logs':key==='diamond'?'diamond ore':'stone blocks'} in ${seconds}s`),arcNode('div','arcMeta',`Wins: ${arcProfile.trials[key]||0}`));const b=arcButton(c,'Start trial',()=>{activeTrial={key,name,target,left:seconds,start:counters[key]||0};$('trialHUD').classList.remove('hidden');closePanel();},true);b.disabled=ST!=='playing'||CFG.mode!=='survival'||!!activeTrial;cards.append(c);}root.append(cards);if(ST!=='playing'||CFG.mode!=='survival')root.append(arcNode('p','tip','Enter a Survival world and press B to start a trial.'));return;}
 const stats=[['World seed',seedStr],['Game mode',CFG.mode],['Day',dayCount],['Level',P.level],['Blocks mined',counters.mined],['Blocks placed',counters.placed],['Distance travelled',`${counters.walked}m`],['Hostile mobs defeated',counters.hunters],['Crafts',counters.crafts],['Advancements',`${qDone.size}/${QUESTS.length}`]];for(const [k,v] of stats){const r=arcNode('div','arcStat');r.append(arcNode('span','',k),arcNode('b','',String(v)));root.append(r);}root.append(arcNode('h3','','World waypoints'));const form=arcNode('div','arcActions'),inp=arcNode('input','arcInput');inp.placeholder='Waypoint name';inp.maxLength=28;form.append(inp);const add=arcButton(form,'Mark current position',()=>{if(worldPins.length>=12)return;worldPins.push([inp.value.trim()||`Waypoint ${worldPins.length+1}`,Math.floor(P.pos.x),Math.floor(P.pos.y),Math.floor(P.pos.z)]);saveGame(false);arcHub('journal');},true);add.disabled=ST!=='playing'||worldPins.length>=12;root.append(form);worldPins.forEach((pin,i)=>{const [name,x,y,z]=pin,r=arcNode('div','arcStat');r.append(arcNode('span','',`${name} · ${x}, ${y}, ${z} · ${Math.round(Math.hypot(P.pos.x-x,P.pos.z-z))}m`));arcButton(r,'Remove',()=>{worldPins.splice(i,1);saveGame(false);arcHub('journal');});root.append(r);});const actions=arcNode('div','arcActions');arcButton(actions,'Export arcade records',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(arcProfile,null,2)],{type:'application/json'}));a.download='voxelcraft-arcade-records.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);});arcButton(actions,'Reset arcade records',()=>{if(confirm('Reset all local minigame scores and trial records?')){arcProfile={points:0,best:{},plays:{},trials:{}};arcSave();arcHub('journal');}});root.append(actions);}
function cancelTrial(msg){if(!activeTrial)return;activeTrial=null;$('trialHUD').classList.add('hidden');if(msg)showHint(msg,3);}
function trialTick(dt){const a=activeTrial;if(!a)return;a.left-=dt;const n=Math.max(0,(counters[a.key]||0)-a.start);$('trialHUD').textContent=`${a.name} · ${Math.min(n,a.target)}/${a.target} · ${Math.max(0,Math.ceil(a.left))}s`;if(n>=a.target){arcProfile.trials[a.key]=(arcProfile.trials[a.key]||0)+1;arcProfile.points+=100;arcSave();cancelTrial('Trial complete! +100 Arcade XP');}else if(a.left<=0)cancelTrial('Time expired. Try again!');}
function arcShuffle(a){for(let i=a.length-1;i>0;i--){const j=rndi(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function arcGrid(a,n,cols,click){const board=arcNode('div','arcBoard');board.style.gridTemplateColumns=`repeat(${cols},1fr)`;a.cells=Array.from({length:n},(_,i)=>{const b=arcNode('button','arcCell','');b.type='button';b.onclick=()=>{if(arc===a&&!a.done)click(i);};board.append(b);return b;});a.body.append(board);return board;}
function arcCanvas(a,w=600,h=280){const c=arcNode('canvas','arcCanvas');c.width=w;c.height=h;a.body.append(c);a.canvas=c;a.ctx=c.getContext('2d');return c;}
function arcPoint(e,c){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];}
function arcFinish(score,message){const a=arc;if(!a||a.done)return;a.done=true;score=Math.max(0,Math.floor(score));arcProfile.plays[a.id]=(arcProfile.plays[a.id]||0)+1;arcProfile.best[a.id]=Math.max(arcProfile.best[a.id]||0,score);const xp=Math.min(250,score);arcProfile.points+=xp;arcSave();a.status.textContent=`${message} · Score ${score} · +${xp} XP · Best ${arcProfile.best[a.id]}`;a.body.querySelectorAll('button').forEach(b=>b.disabled=true);S.level();}
function arcStart(id){arcStop();const def=arcCatalog.find(x=>x[0]===id);if(!def)return;const root=$('arcContent');root.replaceChildren();const a=arc={id,t:0,score:0,done:false};root.append(arcNode('h3','',def[1]));a.status=arcNode('div','arcNotice',def[2]);root.append(a.status);a.body=arcNode('div');root.append(a.body);const foot=arcNode('div','arcActions');arcButton(foot,'Restart',()=>arcStart(id));arcButton(foot,'Back to games',()=>arcHub('games'));root.append(foot);
 if(id==='target'){const c=arcCanvas(a);a.targets=[];a.next=0;a.combo=0;c.onpointerdown=e=>{if(a.done)return;const [x,y]=arcPoint(e,c);const hit=a.targets.findIndex(t=>Math.hypot(x-t.x,y-t.y)<=t.r);if(hit>=0){a.targets.splice(hit,1);a.combo++;a.score+=10+Math.min(10,a.combo);S.bonk();}else{a.combo=0;a.score=Math.max(0,a.score-3);}};}
 if(id==='memory'){a.deck=arcShuffle([...Array(8).keys(),...Array(8).keys()]);a.open=[];a.match=new Set();a.turns=0;a.lock=0;const sym=['◆','✦','☀','♣','☾','⚒','✿','⚡'];const draw=()=>a.cells.forEach((b,i)=>{const on=a.open.includes(i)||a.match.has(i);b.textContent=on?sym[a.deck[i]]:'?';b.style.background=a.match.has(i)?'#32694a':on?'#556c82':'';});a.draw=draw;arcGrid(a,16,4,i=>{if(a.lock>0||a.match.has(i)||a.open.includes(i))return;a.open.push(i);draw();if(a.open.length===2){a.turns++;if(a.deck[a.open[0]]===a.deck[a.open[1]]){a.open.forEach(v=>a.match.add(v));a.open=[];draw();if(a.match.size===16)arcFinish(Math.max(25,260-a.turns*6-Math.floor(a.t)),'All pairs matched');}else a.lock=.8;}});draw();}
 if(id==='mines'){a.mines=new Set();a.revealed=new Set();a.flags=new Set();a.flag=false;const b=arcButton(a.body,'Flag mode: OFF',()=>{a.flag=!a.flag;b.textContent='Flag mode: '+(a.flag?'ON':'OFF');});const near=i=>{const x=i%8,y=i>>3,l=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<8&&y+dy>=0&&y+dy<8)l.push((y+dy)*8+x+dx);return l;};const render=()=>a.cells.forEach((b,i)=>{const rev=a.revealed.has(i);b.textContent=rev?(a.mines.has(i)?'✹':near(i).filter(j=>a.mines.has(j)).length||'·'):a.flags.has(i)?'⚑':'';b.style.background=rev?(a.mines.has(i)?'#a33d35':'#435c52'):'';});const click=i=>{if(a.flag){if(!a.revealed.has(i)){if(a.flags.has(i))a.flags.delete(i);else a.flags.add(i);}render();return;}if(a.flags.has(i)||a.revealed.has(i))return;if(!a.mines.size){const safe=new Set([i,...near(i)]);while(a.mines.size<10){const v=rndi(64);if(!safe.has(v))a.mines.add(v);}}if(a.mines.has(i)){a.revealed.add(i);render();arcFinish(a.revealed.size-1,'TNT exploded');return;}const queue=[i];while(queue.length){const j=queue.pop();if(a.revealed.has(j)||a.flags.has(j)||a.mines.has(j))continue;a.revealed.add(j);if(!near(j).some(k=>a.mines.has(k)))queue.push(...near(j));}render();if(a.revealed.size===54)arcFinish(250+Math.max(0,100-Math.floor(a.t)),'Mine cleared');};arcGrid(a,64,8,click);a.cells.forEach((b,i)=>b.oncontextmenu=e=>{e.preventDefault();if(a.done)return;const old=a.flag;a.flag=true;click(i);a.flag=old;b.blur();});}
 if(id==='fish'){arcCanvas(a,600,160);a.casts=0;a.phase=rnd()*6;a.zone=.2+rnd()*.6;a.width=.12;arcButton(a.body,'REEL IN',()=>{if(a.done)return;const pos=(Math.sin(a.phase)+1)/2;const hit=Math.abs(pos-a.zone)<a.width;if(hit){a.score+=20;S.splash();}else S.deny();a.casts++;if(a.casts===12){arcFinish(a.score,'Tournament finished');return;}a.zone=.12+rnd()*.76;a.width=Math.max(.045,.12-a.casts*.006);a.phase+=1.8;},true);}
 if(id==='parkour'){const c=arcCanvas(a,600,250);a.x=0;a.y=0;a.vy=0;a.ground=true;a.distance=0;a.platforms=[[0,240],[310,180],[560,160]];a.next=790;a.jump=()=>{if(!a.done&&a.ground){a.vy=330;a.ground=false;S.click();}};c.onpointerdown=a.jump;arcButton(a.body,'JUMP (Space)',a.jump,true);}
 if(id==='reaction'){a.round=0;a.ms=[];a.wait=1.5+rnd()*2.5;a.stage='wait';a.signal=arcButton(a.body,'WAIT…',()=>{if(a.done)return;if(a.stage==='wait'){a.ms.push(1000);a.round++;a.status.textContent='Too early! 1000 ms penalty.';}else if(a.stage==='go'){a.ms.push(Math.max(0,performance.now()-a.go));a.round++;}else return;if(a.round===5){const avg=Math.round(a.ms.reduce((x,y)=>x+y,0)/5);arcFinish(Math.max(1,1000-avg),`Average ${avg} ms`);return;}a.stage='wait';a.wait=1.5+rnd()*2.5;a.signal.textContent='WAIT…';a.signal.style.background='#6f443c';},true);a.signal.style.cssText='width:100%;height:130px;font-size:24px;background:#6f443c';}
 if(id==='ore'){a.symbols=['Coal','Iron','Gold','Diamond','Copper','Emerald'];a.colors=['#6e7273','#b7a6a2','#d4ac37','#49d8dd','#d18a60','#38b772'];const next=()=>{a.target=rndi(6);a.board=Array.from({length:16},()=>rndi(6));a.board[rndi(16)]=a.target;a.cells.forEach((b,i)=>{b.textContent=a.symbols[a.board[i]];b.style.background=a.colors[a.board[i]];b.style.color='#17232a';});};arcGrid(a,16,4,i=>{if(a.board[i]===a.target){a.score+=10;S.click();next();}else a.score=Math.max(0,a.score-5);});next();}
 if(id==='maze'){const c=arcCanvas(a,440,440),n=11;a.n=n;a.maze=Array.from({length:n*n},()=>[1,1,1,1]);const visited=new Set([0]),stack=[0],dirs=[[0,-1],[1,0],[0,1],[-1,0]];while(stack.length){const i=stack[stack.length-1],x=i%n,y=Math.floor(i/n),opts=[];dirs.forEach(([dx,dy],d)=>{const nx=x+dx,ny=y+dy,j=ny*n+nx;if(nx>=0&&ny>=0&&nx<n&&ny<n&&!visited.has(j))opts.push([j,d]);});if(!opts.length){stack.pop();continue;}const [j,d]=choice(opts);a.maze[i][d]=0;a.maze[j][(d+2)%4]=0;visited.add(j);stack.push(j);}a.pos=0;a.moves=0;a.move=d=>{if(a.done||a.maze[a.pos][d])return;const [dx,dy]=dirs[d];a.pos+=dx+dy*n;a.moves++;if(a.pos===n*n-1)arcFinish(Math.max(20,400-a.moves-Math.floor(a.t*2)),'Stronghold escaped');};const controls=arcNode('div','arcActions');['↑','→','↓','←'].forEach((v,i)=>arcButton(controls,v,()=>a.move(i)));a.body.append(controls);}
}
function arcTick(dt){const a=arc;if(!a||currentPanel!=='arcade'||a.done)return;a.t+=dt;const ctx=a.ctx;
 if(a.id==='target'){if(a.t>=30){arcFinish(a.score,'Time up');return;}a.next-=dt;if(a.next<=0){a.next=Math.max(.25,.8-a.t*.012);a.targets.push({x:35+rnd()*530,y:35+rnd()*210,r:18+rnd()*10,vx:(rnd()-.5)*90,life:2});}ctx.fillStyle='#142b36';ctx.fillRect(0,0,600,280);for(let i=a.targets.length-1;i>=0;i--){const t=a.targets[i];t.life-=dt;t.x+=t.vx*dt;if(t.life<=0){a.targets.splice(i,1);a.combo=0;continue;}if(t.x<28||t.x>572)t.vx*=-1;for(const [r,col] of [[t.r,'#d3c8a7'],[t.r*.72,'#9b433b'],[t.r*.38,'#efbd45']]){ctx.fillStyle=col;ctx.beginPath();ctx.arc(t.x,t.y,r,0,7);ctx.fill();}}a.status.textContent=`${Math.ceil(30-a.t)}s · Score ${a.score} · Combo ${a.combo}`;}
 if(a.id==='memory'){if(a.lock>0){a.lock-=dt;if(a.lock<=0){a.open=[];a.draw();}}a.status.textContent=`Pairs ${a.match.size/2}/8 · Moves ${a.turns} · ${Math.floor(a.t)}s`;}
 if(a.id==='mines')a.status.textContent=`Safe blocks ${a.revealed.size}/54 · Flags ${a.flags.size}/10 · ${Math.floor(a.t)}s`;
 if(a.id==='fish'){a.phase+=dt*(2.4+a.casts*.15);const x=30+540*(Math.sin(a.phase)+1)/2;ctx.fillStyle='#173b50';ctx.fillRect(0,0,600,160);ctx.fillStyle='#295c77';ctx.fillRect(30,65,540,30);ctx.fillStyle='#6ab87e';ctx.fillRect(30+540*(a.zone-a.width),65,1080*a.width,30);ctx.fillStyle='#f8eac6';ctx.fillRect(x-3,50,6,60);a.status.textContent=`Casts ${a.casts}/12 · Score ${a.score} · Catch the green zone`;}
 if(a.id==='parkour'){const speed=Math.min(255,130+a.t*3.2);a.x+=speed*dt;a.distance=a.x;const oldY=a.y;a.vy-=750*dt;a.y+=a.vy*dt;const floor=a.platforms.some(([x,w])=>a.x+16>=x&&a.x-16<=x+w);a.ground=false;if(oldY>=0&&a.y<=0&&floor){a.y=0;a.vy=0;a.ground=true;}if(a.y< -100){arcFinish(Math.floor(a.distance/10),'You fell');return;}while(a.next<a.x+850){const w=100+rnd()*130;a.platforms.push([a.next,w]);a.next+=w+45+rnd()*Math.min(95,40+a.t*1.8);}a.platforms=a.platforms.filter(([x,w])=>x+w>a.x-250);ctx.fillStyle='#203c4d';ctx.fillRect(0,0,600,250);for(const [x,w] of a.platforms){const px=x-a.x+110;ctx.fillStyle='#67462e';ctx.fillRect(px,166,w,84);ctx.fillStyle='#76ab53';ctx.fillRect(px,166,w,9);}ctx.fillStyle='#ddc19a';ctx.fillRect(98,130-a.y,24,36);a.status.textContent=`Distance ${Math.floor(a.distance/10)} · Jump before gaps`;}
 if(a.id==='reaction'&&a.stage==='wait'){a.wait-=dt;if(a.wait<=0){a.stage='go';a.go=performance.now();a.signal.textContent='CLICK NOW!';a.signal.style.background='#28894d';a.status.textContent=`Round ${a.round+1}/5`;}}
 if(a.id==='ore'){if(a.t>=30){arcFinish(a.score,'Time up');return;}a.status.textContent=`Find ${a.symbols[a.target]} · ${Math.ceil(30-a.t)}s · Score ${a.score}`;}
 if(a.id==='maze'){const n=a.n,w=440/n;ctx.fillStyle='#172b34';ctx.fillRect(0,0,440,440);ctx.fillStyle='#6ab87e';ctx.fillRect((n-1)*w+4,(n-1)*w+4,w-8,w-8);ctx.strokeStyle='#a8b8ac';ctx.lineWidth=3;ctx.beginPath();a.maze.forEach((m,i)=>{const x=i%n*w,y=Math.floor(i/n)*w;[[x,y,x+w,y],[x+w,y,x+w,y+w],[x,y+w,x+w,y+w],[x,y,x,y+w]].forEach(([x1,y1,x2,y2],d)=>{if(m[d]){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);}});});ctx.stroke();ctx.fillStyle='#e2b761';ctx.beginPath();ctx.arc((a.pos%n+.5)*w,(Math.floor(a.pos/n)+.5)*w,w*.23,0,7);ctx.fill();a.status.textContent=`Moves ${a.moves} · ${Math.floor(a.t)}s · Reach green exit`;}
}
function bindArcade(){for(const id of ['arcTitle','arcPause','arcHUD'])$(id).onclick=()=>openPanel('arcade');$('arcX').onclick=closePanel;$('arcGames').onclick=()=>arcHub('games');$('arcTrials').onclick=()=>arcHub('trials');$('arcJournal').onclick=()=>arcHub('journal');$('invSearch').oninput=()=>{mcInvPage=0;renderInventory();};$('mcBlockCategory').onchange=()=>{mcInvPage=0;renderInventory();};$('mcPrev').onclick=()=>{mcInvPage--;renderInventory();};$('mcNext').onclick=()=>{mcInvPage++;renderInventory();};$('craftOnly').onchange=renderInventory;document.addEventListener('keydown',e=>{if(currentPanel!=='arcade'||!arc||arc.done||e.target.tagName==='INPUT')return;if(arc.id==='maze'){const d=({ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3})[e.code];if(d!==undefined){e.preventDefault();e.stopImmediatePropagation();arc.move(d);}}if(arc.id==='parkour'&&e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();arc.jump();}},true);}

/* ============================== BOOT ============================== */
let booted=false;
function showErr(msg){
 $('errMsg').textContent=msg;
 $('err').classList.remove('hidden');
 $('title').classList.add('hidden');
}
const cmdNames='advancement attribute ban ban-ip banlist bossbar clear clone compute damage data datapack debug defaultgamemode deop dialog difficulty effect enchant execute experience fetchprofile fill fillbiome forceload function gamemode gamerule give help item jfr kick kill list locate loot me msg op pardon pardon-ip particle perf place playsound posteffect publish random recipe reload return ride rotate save-all save-off save-on say schedule scoreboard seed setblock setidletimeout setworldspawn spawnpoint spectate spreadplayers stop stopsound stopwatch summon swing tag team teammsg teleport tell tellraw test tick time title tm tp transfer trigger unpublish version w waypoint weather whitelist worldborder xp'.split(' ');
const cmdHelp={help:'[command]',give:'@s <item> [count]',clear:'[@s] [item] [count]',gamemode:'<survival|creative|adventure|spectator> [@s]',teleport:'[@s] <x> <y> <z>',tp:'[@s] <x> <y> <z>',setblock:'<x> <y> <z> <block> [replace|keep|destroy]',fill:'<x1> <y1> <z1> <x2> <y2> <z2> <block> [replace [filter]|keep|outline|hollow|destroy]',clone:'<x1> <y1> <z1> <x2> <y2> <z2> <x> <y> <z> [masked|replace]',summon:'<entity> [x y z]',kill:'[@s|@e[type=...]]',time:'<set|add|query> <day|night|noon|midnight|ticks|daytime|gametime>',weather:'<clear|rain|thunder> [seconds]',difficulty:'[peaceful|easy|normal|hard]',gamerule:'<minecraft:keep_inventory|minecraft:advance_time|minecraft:spawn_mobs|minecraft:advance_weather> [true|false]',experience:'<add|set|query> @s <amount> [points|levels]',xp:'<add|set|query> @s <amount> [points|levels]',execute:'[as @s] [at @s] [positioned x y z] [if|unless block x y z block] run <command>',scoreboard:'objectives add <name> dummy | objectives list | players set/add/remove/get/reset @s <objective> [value]',trigger:'<objective> [add|set] [value]',tag:'@s|@e[type=...] <add|remove|list> [tag]',random:'<value|roll> <min>..<max>',spawnpoint:'[@s] [x y z]',setworldspawn:'[x y z]',worldborder:'get',damage:'@s|@e[type=...] <amount>',effect:'<give|clear> @s <effect> [seconds] [amplifier]',rotate:'@s <yaw> <pitch>',title:'@s <title|subtitle|actionbar|clear|reset> [text]',tellraw:'@s <JSON text>',say:'<message>',me:'<action>',msg:'@s <message>',tell:'@s <message>',w:'@s <message>',list:'',seed:'',version:'','save-all':'','save-off':'','save-on':'',stopwatch:'<create|query|restart|remove> <id>',tick:'<freeze|unfreeze|query>',item:'replace entity @s weapon.mainhand with <item> [count]',advancement:'<grant|revoke> @s everything',recipe:'give @s *',locate:'biome <plains|forest|desert|snowy_plains|mountains>',playsound:'<sound> [source] [@s]',stopsound:'@s',particle:'<particle> [x y z]',spreadplayers:'<x> <z> <spread> <range> false @s',bossbar:'<add|remove|list|set|get> <id> [name|value|max|visible|players] [value]',compute:'<number> | <min>..<max>',defaultgamemode:'<mode>',swing:'@s',waypoint:'list',dialog:'clear @s',team:'<add|remove|list|join|leave> [name] [@s]',teammsg:'<message>',tm:'<message>',attribute:'@s minecraft:max_health base get',forceload:'query',schedule:'function <local macro> <seconds>s | clear <macro>',function:'<local macro>',return:'<integer>'};
const cmdImplemented=new Set(Object.keys(cmdHelp));
let cmdHistory=[],cmdIndex=0,cmdOrigin=null,cmdScores=Object.create(null),cmdTags=new Set(),cmdTimers=Object.create(null),cmdBars=Object.create(null),cmdTeams=Object.create(null),cmdTeam='',cmdEffects={},cmdMacros=Object.create(null),cmdScheduled=[],cmdFrozen=false,cmdSave=true,cmdAdvanceTime=true,cmdAdvanceWeather=true;
const cmdAlias={tp:'teleport',xp:'experience',tell:'msg',w:'msg',tm:'teammsg'};
const cmdItemNames=Object.assign(Object.create(null),MC_IDS,{coal:100,gold_ingot:101,diamond:102,stick:103,sweet_berries:104,raw_beef:105,cooked_beef:106,beef:105,wooden_pickaxe:107,stone_pickaxe:108,iron_pickaxe:109,diamond_pickaxe:110,stone_axe:111,iron_sword:112,iron_ingot:113,stone_shovel:114,wooden_axe:115,iron_axe:116,diamond_axe:117,wooden_sword:118,stone_sword:119,diamond_sword:120,wooden_shovel:121,iron_shovel:122,diamond_shovel:123});
function cmdFail(s){throw Error(s)}function cmdNum(v,min=-1e9,max=1e9){if(v===undefined||v===''||!Number.isFinite(Number(v))||Number(v)<min||Number(v)>max)cmdFail('Invalid number: '+v);return Number(v)}function cmdInt(v,min=-1e9,max=1e9){let n=cmdNum(v,min,max);if(!Number.isInteger(n))cmdFail('Expected integer: '+v);return n}function cmdID(n,item=false){n=String(n||'').replace(/^minecraft:/,'');let id=(item?cmdItemNames:MC_IDS)[n];if(id===undefined||(!item&&id!==0&&REG[id]?.item))cmdFail('Unknown '+(item?'item':'block')+': '+n);return id}
function cmdPos(a,block=true){if(a.length<3)cmdFail('Expected x y z');let origin=cmdOrigin||[P.pos.x,P.pos.y,P.pos.z];let p=a.slice(0,3).map((v,i)=>v[0]==='~'?origin[i]+(v.length>1?cmdNum(v.slice(1)):0):cmdNum(v));if(block)p=p.map(Math.floor);if(!insideWorld(Math.floor(p[0]),Math.floor(p[2]))||p[1]<MIN_Y||p[1]>=WH)cmdFail('Position outside world limits');return p}
function cmdPlayer(v){if(!['@s','@p','@a','@r','Player'].includes(v))cmdFail('Only the local player is supported');}function cmdEntities(v){if(v==='@e')return mcSummons.slice();const m=/^@e\[type=([\w:]+)\]$/.exec(v||'');if(m)return mcSummons.filter(e=>e.name===m[1].replace('minecraft:',''));return null}
function cmdTeleport(p){P.pos.set(...p);P.vel.set(0,0,0);P.fallDist=0;lastCCX=1e9;streamChunks(Math.floor(p[0])>>4,Math.floor(p[2])>>4,1);camera.position.set(P.pos.x,P.pos.y+P.eye,P.pos.z);}
function cmdBox(a,b){let lo=a.map((v,i)=>Math.min(v,b[i])),hi=a.map((v,i)=>Math.max(v,b[i]));if(hi.some((v,i)=>v-lo[i]>96)||hi.reduce((n,v,i)=>n*(v-lo[i]+1),1)>32768)cmdFail('Maximum 32,768 blocks and 96-block axis span');let out=[];for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)out.push([x,y,z]);return {lo,hi,out}}
function cmdBatch(cells){let old=cells.map(([x,y,z,id])=>[x,y,z,getBlock(x,y,z),id]);workshopBatch(cells);if(old.length){workshopUndo.push(old);if(workshopUndo.length>5)workshopUndo.shift();}return cells.length+' blocks changed'}
function cmdText(s){try{const j=JSON.parse(s);return typeof j==='string'?j:typeof j.text==='string'?j.text:s}catch{return s}}
function cmdRange(s){const m=/^(-?\d+)\.\.(-?\d+)$/.exec(s||'');if(!m)cmdFail('Expected min..max');let a=cmdInt(m[1]),b=cmdInt(m[2]);if(a>b)cmdFail('Invalid range');return a+Math.floor(Math.random()*(b-a+1))}
function cmdRun(raw,depth=0){if((hardcore||CFG.allowCheats===false&&CFG.mode!=='creative')&&!/^\/?(help|seed|version|list|locate)(\s|$)/i.test(raw.trim()))cmdFail('Cheats disabled in Settings.');if(depth>8)cmdFail('Command nesting limit');let a=raw.trim().replace(/^\//,'').split(/\s+/),name=a.shift().toLowerCase();if(!cmdNames.includes(name))cmdFail('Unknown command: '+name);if(!cmdImplemented.has(name))cmdFail('/'+name+' is in the Java 26.4 reference but not implemented in this single-player engine.');name=cmdAlias[name]||name;let t=a.join(' '),v=a[0];switch(name){
case 'help':return v?'/'+v+' '+(cmdHelp[v]??'(reference only)'):(cmdNames.map(n=>'/'+n+(cmdImplemented.has(n)?'':'*')).join(' · ')+'\n* Reference only.');case 'version':return 'Voxelcraft 26.4 • Java 26.4-inspired browser edition';case 'seed':return seedStr;case 'list':return '1 local player: Player';case 'say':case 'me':case 'teammsg':return 'Player: '+t;case 'msg':cmdPlayer(a.shift());return 'Player → Player: '+a.join(' ');case 'tellraw':cmdPlayer(a.shift());return cmdText(a.join(' '));
case 'gamemode':case 'defaultgamemode':if(!MODES.includes(v))cmdFail('Invalid game mode');if(a[1])cmdPlayer(a[1]);CFG.mode=v;applyMode();persistSettings();return 'Mode: '+v;
case 'give':cmdPlayer(a.shift());{let id=cmdID(a[0],true),n=cmdInt(a[1]??'1',1,999);if(!id)cmdFail('Cannot give air');addItem(id,n,true);return 'Gave '+n+' '+REG[id].name;}
case 'clear':{if(a[0]?.startsWith('@')||a[0]==='Player')cmdPlayer(a.shift());if(!a.length){inv={};hotbar=Array(9).fill(0);updateHotbarDOM();return 'Inventory cleared';}let id=cmdID(a[0],true),n=Math.min(inv[id]||0,cmdInt(a[1]??'999',0,999));if(n)takeItems([[id,n]]);return 'Removed '+n;}
case 'item':if(a[0]!=='replace'||a[1]!=='entity'||a[3]!=='weapon.mainhand'||a[4]!=='with')cmdFail(cmdHelp.item);cmdPlayer(a[2]);{let id=cmdID(a[5],true);if(!id)cmdFail('Cannot give air');addItem(id,cmdInt(a[6]??'1',1,999),true);hotbar[sel]=id;updateHotbarDOM();return 'Main hand: '+REG[id].name;}
case 'teleport':if(a[0]?.startsWith('@')||a[0]==='Player')cmdPlayer(a.shift());cmdTeleport(cmdPos(a,false));return 'Teleported: '+P.pos.toArray().map(n=>n.toFixed(2)).join(' ');
case 'spawnpoint':case 'setworldspawn':if(a[0]?.startsWith('@'))cmdPlayer(a.shift());spawnV=V3(...(a.length?cmdPos(a,false):P.pos.toArray()));return 'Respawn point updated';
case 'setblock':{let p=cmdPos(a),id=cmdID(a[3]),mode=a[4]||'replace';if(!['replace','keep','destroy'].includes(mode))cmdFail('Invalid setblock mode');if(mode==='keep'&&getBlock(...p))return 'Block unchanged';return cmdBatch([[...p,id]]);}
case 'fill':{let box=cmdBox(cmdPos(a),cmdPos(a.slice(3))),id=cmdID(a[6]),mode=a[7]||'replace',filter=a[8]?cmdID(a[8]):null;if(!['replace','keep','outline','hollow','destroy'].includes(mode))cmdFail('Invalid fill mode');return cmdBatch(box.out.flatMap(p=>{let edge=p.some((n,i)=>n===box.lo[i]||n===box.hi[i]),old=getBlock(...p);if(mode==='keep'&&old||mode==='outline'&&!edge||filter!==null&&old!==filter)return [];let next=mode==='hollow'&&!edge?0:id;return old===next?[]:[[...p,next]];}));}
case 'clone':{let box=cmdBox(cmdPos(a),cmdPos(a.slice(3))),dest=cmdPos(a.slice(6)),cells=box.out.map(p=>[...p.map((n,i)=>dest[i]+n-box.lo[i]),getBlock(...p)]);for(const [x,y,z] of cells)if(!insideWorld(x,z)||y<MIN_Y||y>=WH)cmdFail('Destination outside world');return cmdBatch(cells.filter(p=>a[9]!=='masked'||p[3]));}
case 'summon':{let n=v?.replace('minecraft:',''),p=a.length>1?cmdPos(a.slice(1),false):[P.pos.x+2,P.pos.y,P.pos.z+2];if(!mcSpawn(n,p[0],p[2]))cmdFail('Unknown entity, no ground, or entity cap');let m=mcSummons.at(-1);m.y=p[1];m.g.position.y=p[1];return 'Summoned '+n;}
case 'kill':case 'damage':{let target=v||'@s',es=cmdEntities(target),d=name==='kill'?Infinity:cmdNum(a[1],0,10000);if(es){for(const m of es){m.hp-=d;if(m.hp<=0){scene.remove(m.g);mcSummons.splice(mcSummons.indexOf(m),1)}}return 'Affected '+es.length+' entities';}cmdPlayer(target);P.hp=Math.max(0,P.hp-d);updateHearts();if(P.hp===0){closePanel();die();}return 'Player health: '+P.hp;}
case 'time':{let action=v,values={day:1000,noon:6000,night:13000,midnight:18000};if(action==='query')return a[1]==='day'?String(dayCount):String(Math.floor(worldT*24000));let n=values[a[1]]??cmdNum(a[1],0,1e9);if(action==='set')worldT=n%24000/24000;else if(action==='add'){let total=worldT+n/24000;dayCount+=Math.floor(total);worldT=total%1;}else cmdFail(cmdHelp.time);return 'Time: '+Math.round(worldT*24000);}
case 'weather':if(!['clear','rain','thunder','snow'].includes(v))cmdFail(cmdHelp.weather);terra.weather=v==='thunder'?'storm':v;terra.timer=cmdNum(a[1]??'300',1,86400);return 'Weather: '+v;
case 'difficulty':if(!v)return CFG.difficulty;if(!['peaceful','easy','normal','hard'].includes(v))cmdFail('Invalid difficulty');CFG.difficulty=v;persistSettings();return 'Difficulty: '+v;
case 'gamerule':{let k=v?.replace('minecraft:',''),map={keep_inventory:'keepItems',keepInventory:'keepItems',spawn_mobs:'spawnMobs',doMobSpawning:'spawnMobs',advance_time:'time',doDaylightCycle:'time',advance_weather:'weather',doWeatherCycle:'weather'};if(!map[k])cmdFail('Supported: '+Object.keys(map).join(', '));let key=map[k],old=key==='time'?cmdAdvanceTime:key==='weather'?cmdAdvanceWeather:CFG[key];if(a[1]===undefined)return k+' = '+old;if(!['true','false'].includes(a[1]))cmdFail('Use true or false');let b=a[1]==='true';if(key==='time')cmdAdvanceTime=b;else if(key==='weather')cmdAdvanceWeather=b;else CFG[key]=b;persistSettings();syncSettingsUI();return k+' = '+(key==='keepItems'?CFG.keepItems:b);}
case 'experience':{let op=v;cmdPlayer(a[1]);if(op==='query')return String(a[2]==='levels'?P.level:P.xp);let n=cmdInt(a[2],-1e6,1e6)*(a[3]==='levels'?60:1);if(!['add','set'].includes(op))cmdFail(cmdHelp.experience);P.xp=Math.max(0,op==='set'?n:P.xp+n);P.level=Math.floor(P.xp/60)+1;updateXPDOM();return 'XP '+P.xp+' · level '+P.level;}
case 'random':return String(cmdRange(a[1]||v));case 'compute':return String(t.includes('..')?cmdRange(t):cmdNum(t));
case 'execute':{let old=cmdOrigin;try{while(a.length){let k=a.shift();if(k==='run')return cmdRun(a.join(' '),depth+1);if(k==='as'||k==='at')cmdPlayer(a.shift());else if(k==='positioned')cmdOrigin=cmdPos(a.splice(0,3),false);else if(k==='if'||k==='unless'){if(a.shift()!=='block')cmdFail('Only block conditions supported');let p=cmdPos(a.splice(0,3)),same=getBlock(...p)===cmdID(a.shift());if(same!==(k==='if'))return 'Condition failed';}else cmdFail('Unsupported execute modifier '+k);}cmdFail('Missing run');}finally{cmdOrigin=old;}}
case 'scoreboard':{let [kind,op,key,obj,num]=a;if(kind==='objectives'){if(op==='list')return Object.keys(cmdScores).join(', ')||'No objectives';if(op==='add'){if(!/^[\w.-]{1,32}$/.test(key)||obj!=='dummy')cmdFail('Use a dummy objective');if(key in cmdScores)cmdFail('Objective exists');cmdScores[key]=0;}else if(op==='remove'){delete cmdScores[key];}else cmdFail('Unsupported objective action');return 'Objectives updated';}if(kind!=='players')cmdFail(cmdHelp.scoreboard);cmdPlayer(key);if(!(obj in cmdScores))cmdFail('Unknown objective');if(op==='get')return String(cmdScores[obj]);if(op==='reset')cmdScores[obj]=0;else{let n=cmdInt(num);if(op==='set')cmdScores[obj]=n;else if(op==='add')cmdScores[obj]+=n;else if(op==='remove')cmdScores[obj]-=n;else cmdFail('Unsupported score operation');}return obj+' = '+cmdScores[obj];}
case 'trigger':if(!(v in cmdScores))cmdFail('Unknown objective');if(a[1]&&!['set','add'].includes(a[1]))cmdFail(cmdHelp.trigger);{let n=cmdInt(a[2]??'1');cmdScores[v]=a[1]==='set'?n:cmdScores[v]+n;return v+' = '+cmdScores[v];}
case 'tag':{let es=cmdEntities(v);if(!es)cmdPlayer(v);let sets=es?es.map(m=>m.tags||(m.tags=new Set())):[cmdTags];if(a[1]==='list')return sets.map(s=>[...s].join(', ')).join('\n')||'No tags';if(!['add','remove'].includes(a[1])||!a[2])cmdFail(cmdHelp.tag);for(const s of sets)s[a[1]==='add'?'add':'delete'](a[2]);return 'Tags updated';}
case 'rotate':cmdPlayer(v);P.yaw=-cmdNum(a[1])*Math.PI/180;P.pitch=-cmdNum(a[2],-90,90)*Math.PI/180;return 'Rotation set';case 'title':cmdPlayer(a.shift());{let action=a.shift();if(['clear','reset'].includes(action)){$('cmdTitle').textContent='';return 'Title cleared';}if(!['title','subtitle','actionbar'].includes(action))cmdFail('Unsupported title action');$('cmdTitle').textContent=cmdText(a.join(' '));clearTimeout(cmdTitleTimer);cmdTitleTimer=setTimeout(()=>$('cmdTitle').textContent='',4000);return 'Title displayed';}
case 'worldborder':if(v!=='get')cmdFail('Fixed world border: only get supported');return '30000000';case 'save-all':saveGame(true);return 'Saved';case 'save-off':cmdSave=false;return 'Autosave disabled';case 'save-on':cmdSave=true;return 'Autosave enabled';case 'stopwatch':{let k=a[1];if(!k)cmdFail('Name required');if(v==='query'){if(!(k in cmdTimers))cmdFail('Unknown stopwatch');return ((performance.now()-cmdTimers[k])/1000).toFixed(2)+' s';}if(v==='remove')delete cmdTimers[k];else if(['create','restart'].includes(v))cmdTimers[k]=performance.now();else cmdFail(cmdHelp.stopwatch);return 'Stopwatch updated';}
case 'tick':if(v==='freeze')cmdFrozen=true;else if(v==='unfreeze')cmdFrozen=false;else if(v!=='query')cmdFail(cmdHelp.tick);return cmdFrozen?'Simulation frozen':'Simulation running';
case 'effect':{let action=a.shift();cmdPlayer(a.shift());let n=a[0]?.replace('minecraft:','');if(action==='clear'){if(n)delete cmdEffects[n];else cmdEffects={};return 'Effects cleared';}if(action!=='give'||!['speed','slowness','regeneration','instant_health','instant_damage','night_vision','water_breathing','freezing','hunger','saturation','poison','jump_boost','slow_falling','levitation','dolphins_grace'].includes(n))cmdFail('Supported effects: speed, slowness, regeneration, instant_health, instant_damage, night_vision, water_breathing, freezing, hunger, saturation, poison, jump_boost, slow_falling, levitation, dolphins_grace');let amp=cmdInt(a[2]??'0',0,4);if(n==='instant_health'||n==='instant_damage'){P.hp=clamp(P.hp+(n==='instant_health'?4:-6)*2**amp,0,20);updateHearts();if(P.hp===0){closePanel();die();}}else cmdEffects[n]={left:cmdNum(a[1]??'30',1,3600),amp};return 'Effect: '+n;}
case 'advancement':if(a[2]!=='everything'||!['grant','revoke'].includes(v))cmdFail(cmdHelp.advancement);cmdPlayer(a[1]);qDone=v==='grant'?new Set(QUESTS.map(q=>q.k)):new Set();return 'Advancements updated';case 'recipe':if(v!=='give'||a[2]!=='*')cmdFail(cmdHelp.recipe);cmdPlayer(a[1]);return 'All '+RECIPES.length+' recipes are already unlocked in Voxelcraft';
case 'locate':{if(v!=='biome')cmdFail('Only biome search supported');let names=['plains','forest','desert','snowy_plains','mountains'],target=names.indexOf(a[1]?.replace('minecraft:',''));if(target<0)cmdFail('Unknown biome');for(let r=0;r<=4096;r+=64)for(let j=0;j<Math.max(1,Math.ceil(r/16));j++){let ang=j/Math.max(1,Math.ceil(r/16))*Math.PI*2,x=Math.floor(P.pos.x+Math.cos(ang)*r),z=Math.floor(P.pos.z+Math.sin(ang)*r);if(insideWorld(x,z)&&columnInfo(x,z).b===target)return 'Biome near '+x+' '+columnInfo(x,z).h+' '+z;}return 'No match within 4096 blocks';}
case 'playsound':aInit();aResume();aTone(440+(seedHash(v||'sound')%400),{dur:.2,vol:.15});return 'Played synthesized sound preview';case 'stopsound':setMute(true);return 'Local sound muted (M to restore)';case 'particle':{let p=a.length>=4?cmdPos(a.slice(1),false):P.pos.toArray();cmdSpark(p);return 'Particle burst';}
case 'spreadplayers':{let x=cmdNum(a[0]),z=cmdNum(a[1]),r=cmdNum(a[3],1,10000);cmdPlayer(a[5]);let px=Math.floor(x+(rnd()-.5)*2*r),pz=Math.floor(z+(rnd()-.5)*2*r);if(!insideWorld(px,pz))cmdFail('Outside world');cmdTeleport([px+.5,safeSurface(px,pz),pz+.5]);return 'Player spread';}
case 'bossbar':{let id=a[1];if(v==='list')return Object.keys(cmdBars).join(', ')||'No bossbars';if(!id)cmdFail('ID required');if(v==='add')cmdBars[id]={name:cmdText(a.slice(2).join(' ')),value:0,max:100,visible:true};else if(v==='remove')delete cmdBars[id];else{let b=cmdBars[id];if(!b)cmdFail('Unknown bossbar');let k=a[2];if(v==='get')return String(b[k]);if(v!=='set')cmdFail(cmdHelp.bossbar);if(k==='value'||k==='max')b[k]=cmdNum(a[3],k==='max'?1:0,1e9);else if(k==='visible')b[k]=a[3]==='true';else if(k==='name')b[k]=cmdText(a.slice(3).join(' '));else if(k==='players')cmdPlayer(a[3]);else cmdFail('Unsupported bossbar field');}cmdDrawBars();return 'Bossbars updated';}
case 'team':{let id=a[1];if(v==='list')return Object.keys(cmdTeams).join(', ')||'No teams';if(v==='add'){if(!id)cmdFail('Name required');cmdTeams[id]=true;}else if(v==='remove'){delete cmdTeams[id];if(cmdTeam===id)cmdTeam='';}else if(v==='join'){if(!cmdTeams[id])cmdFail('Unknown team');if(a[2])cmdPlayer(a[2]);cmdTeam=id;}else if(v==='leave'){if(id)cmdPlayer(id);cmdTeam='';}else cmdFail(cmdHelp.team);return 'Team: '+(cmdTeam||'none');}case 'swing':cmdPlayer(v);swingT=.25;return 'Swing';case 'waypoint':return worldPins.map(p=>p.join(' ')).join('\n')||'No waypoints';case 'dialog':if(v!=='clear')cmdFail('Only clear supported');cmdPlayer(a[1]);$('cmdTitle').textContent='';return 'Dialog cleared';case 'attribute':cmdPlayer(v);if(a[1]?.replace('minecraft:','')!=='max_health'||a[2]!=='base'||a[3]!=='get')cmdFail(cmdHelp.attribute);return '20';case 'forceload':if(v!=='query')cmdFail('Only query supported');return chunks.size+' currently cached chunks';
case 'function':if(!cmdMacros[v])cmdFail('Create a local macro in the console first');for(const line of cmdMacros[v])cmdRun(line,depth+1);return 'Macro executed';case 'schedule':if(v==='clear'){cmdScheduled=cmdScheduled.filter(x=>x.name!==a[1]);return 'Schedule cleared';}if(v!=='function'||!cmdMacros[a[1]]||!/^\d+s$/.test(a[2]||''))cmdFail(cmdHelp.schedule);cmdScheduled.push({name:a[1],left:cmdInt(a[2].slice(0,-1),1,3600)});return 'Macro scheduled';case 'return':return String(cmdInt(v));default:cmdFail('Not implemented');}}
let cmdTitleTimer,cmdEffectClock=0;function cmdSpark(p){spawnBurst(p[0],p[1],p[2],[.8,.9,1],32,.8,3);}
function cmdDrawBars(){let el=$('cmdBars');el.replaceChildren();for(const b of Object.values(cmdBars).filter(x=>x.visible)){let row=document.createElement('div'),label=document.createElement('div'),bar=document.createElement('progress');label.textContent=b.name;bar.max=b.max;bar.value=clamp(b.value,0,b.max);row.append(label,bar);el.append(row);}}
function cmdTick(dt){for(const [k,e] of Object.entries(cmdEffects)){e.left-=dt;if(e.left<=0)delete cmdEffects[k];}cmdEffectClock+=dt;if(cmdEffectClock>=1){cmdEffectClock=0;let e=cmdEffects;if(e.regeneration){P.hp=Math.min(20,P.hp+1+e.regeneration.amp);updateHearts();}if(e.poison&&P.hp>1)damage(Math.min(P.hp-1,1+e.poison.amp),false);if(e.freezing)damage(1+e.freezing.amp,false);if(e.hunger)terra.food=Math.max(0,terra.food-2);if(e.saturation)terra.food=Math.min(100,terra.food+5);}for(const s of cmdScheduled.slice()){s.left-=dt;if(s.left<=0){cmdScheduled.splice(cmdScheduled.indexOf(s),1);try{cmdRun('function '+s.name)}catch(e){cmdLog(e.message,true)}}}}
function cmdLog(t,error=false){let p=document.createElement('div');p.textContent=t;p.style.color=error?'#ff9999':'#d9f4bd';$('cmdOutput').append(p);while($('cmdOutput').children.length>100)$('cmdOutput').firstChild.remove();$('cmdOutput').scrollTop=$('cmdOutput').scrollHeight;}
function cmdSuggest(){let q=$('cmdInput').value.trim().replace(/^\//,''),a=q.split(/\s+/),l=$('cmdSuggest');l.replaceChildren();let candidates=a.length===1?cmdNames.filter(n=>n.startsWith(a[0])).map(n=>'/'+n):['give','setblock','fill','summon'].includes(a[0])?[...(a[0]==='summon'?MC_ENTITIES:Object.keys(cmdItemNames))].filter(n=>n.startsWith(a.at(-1).replace('minecraft:',''))).slice(0,12).map(n=>'/'+a.slice(0,-1).join(' ')+' minecraft:'+n):[];for(const n of candidates.slice(0,9)){let b=document.createElement('button');b.className='mcbtn';b.textContent=n;b.onclick=()=>{$('cmdInput').value=n+' ';$('cmdInput').focus();cmdSuggest()};l.append(b);}}
function cmdBind(){let input=$('cmdInput');$('cmdClose').onclick=closePanel;$('cmdOpen').onclick=()=>openPanel('commands');$('cmdRun').onclick=()=>{let s=input.value.trim();if(!s)return;cmdHistory.push(s);cmdIndex=cmdHistory.length;cmdLog('> '+s);try{cmdLog(cmdRun(s))}catch(e){cmdLog(e.message,true)}input.value='';cmdSuggest();input.focus()};input.oninput=cmdSuggest;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('cmdRun').click()}if(e.key==='Escape'){e.preventDefault();closePanel()}if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cmdIndex=clamp(cmdIndex+(e.key==='ArrowUp'?-1:1),0,cmdHistory.length);input.value=cmdHistory[cmdIndex]||'';cmdSuggest()}if(e.key==='Tab'&&$('cmdSuggest').firstChild){e.preventDefault();$('cmdSuggest').firstChild.click()}};$('cmdSearch').oninput=cmdCatalog;$('cmdReference').onchange=cmdCatalog;cmdCatalog();$('cmdMacroSave').onclick=()=>{let n=$('cmdMacroName').value.trim(),lines=$('cmdMacroBody').value.split('\n').map(s=>s.trim()).filter(Boolean);if(!/^[\w:.-]{1,48}$/.test(n)||!lines.length||lines.length>32)return cmdLog('Invalid macro name or line count (max 32)',true);cmdMacros[n]=lines;cmdLog('Macro saved for this session: /function '+n)};}
function cmdCatalog(){let el=$('cmdCatalog');el.replaceChildren();let q=$('cmdSearch').value.toLowerCase();for(const n of cmdNames.filter(x=>x.includes(q)&&($('cmdReference').checked||cmdImplemented.has(x)))){let b=document.createElement('button');b.className='cmdRef';b.textContent='/'+n+' '+(cmdImplemented.has(n)?' · playable':' · reference only');b.title=cmdHelp[n]||'Requires unsupported game/server subsystem';b.onclick=()=>{$('cmdInput').value='/'+n+' ';cmdLog('/'+n+' '+(cmdHelp[n]??'Reference only; not implemented.'));$('cmdInput').focus();cmdSuggest()};el.append(b);}}

/* Java resource-pack bridge. Only local image and JSON assets are read; no code is run. */
let jpFallback=new Map(),jpActive=null,jpBusy=false,jpSummary='',jpIcePos='',jpIceTime=0;
function jpSetStatus(t){jpSummary=t;$('jpStatus').textContent=t;if(!renderer&&$('loadTxt'))$('loadTxt').textContent=t;}
function jpDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('voxelcraft.java.packs',1);r.onupgradeneeded=()=>r.result.createObjectStore('packs');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function jpStorage(mode,value){const db=await jpDB();return new Promise((resolve,reject)=>{const tx=db.transaction('packs',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('packs'),r=mode==='get'?store.get('active'):mode==='put'?store.put(value,'active'):store.delete('active');let result;r.onsuccess=()=>{result=r.result};tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||r.error)};});}
function jpBase(){for(const [id,r] of Object.entries(REG)){if(r.item)continue;if(!jpFallback.has(+id))jpFallback.set(+id,{tiles:r.tiles.slice(),faces:r.faces?.slice()});else{const b=jpFallback.get(+id);r.tiles=b.tiles.slice();if(b.faces)r.faces=b.faces.slice();else delete r.faces;}}}
function jpAddNames(names){const before=jpExtra.length;jpRegister(names);if(jpExtra.length!==before){for(const n of jpExtra){const id=MC_IDS[n];if(!CREATIVE_INV.includes(id))CREATIVE_INV.push(id);cmdItemNames[n]=id;}try{window.OrbitStorage.setItem(JP_KEY,JSON.stringify(jpExtra));}catch(e){}jpBase();return true;}return false;}
function jpRemapSave(d){if(!d||typeof d!=='object')return;if(Array.isArray(d.jpItems)){const names=d.jpItems.slice(0,1800);if(names.some(n=>typeof n!=='string'||!/^[a-z0-9_]{1,100}$/.test(n)))throw Error('Invalid item catalog');registerExtraItems(names);for(const n of extraItems){const id=MC_IDS[n];if(!CREATIVE_INV.includes(id))CREATIVE_INV.push(id);cmdItemNames[n]=id;}try{window.OrbitStorage.setItem(accountScope('voxelcraft.java.items.v1'),JSON.stringify(extraItems))}catch{}const map=id=>id>=10000&&id<10000+names.length?(MC_IDS[names[id-10000]]??id):id;const obj=v=>{if(!v||typeof v!=='object'||Array.isArray(v))return v;const o=Object.create(null);for(const [k,n] of Object.entries(v))if(/^\d+$/.test(k))o[map(+k)]=n;return o;};d.inv=obj(d.inv);d.wear=obj(d.wear);if(Array.isArray(d.hb))d.hb=d.hb.map(map);if(d.armor&&typeof d.armor==='object')for(const k of Object.keys(d.armor))d.armor[k]=map(d.armor[k]);if(Array.isArray(d.drops))for(const v of d.drops)if(v&&typeof v==='object'){v.items=obj(v.items);if(Array.isArray(v.bar))v.bar=v.bar.map(map);if(v.worn&&typeof v.worn==='object')for(const k of Object.keys(v.worn))v.worn[k]=map(v.worn[k]);}if(Array.isArray(d.kits))d.kits=d.kits.map(bar=>Array.isArray(bar)?bar.map(map):null);if(d.stations&&typeof d.stations==='object')for(const v of Object.values(d.stations))if(v&&typeof v==='object'){v.items=obj(v.items);if(v.job)v.job.id=map(v.job.id);}d.jpItems=extraItems.slice();}if(!Array.isArray(d.jpExtra))return;const names=d.jpExtra.slice(0,300);if(names.some(n=>typeof n!=='string'||!/^\w{1,100}$/.test(n)))throw Error('Invalid extended block catalog');const changed=jpAddNames(names);const map=id=>id>=4000&&id<4000+names.length?(MC_IDS[names[id-4000]]??id):id;if(Array.isArray(d.ed))for(const a of d.ed)if(Array.isArray(a)&&a.length===4)a[3]=map(a[3]);if(Array.isArray(d.hb))d.hb=d.hb.map(map);if(Array.isArray(d.kits))d.kits=d.kits.map(bar=>Array.isArray(bar)?bar.map(map):null);if(Array.isArray(d.drops))for(const v of d.drops)if(v&&typeof v==='object'){if(Array.isArray(v.bar))v.bar=v.bar.map(map);if(v.items&&typeof v.items==='object')v.items=Object.fromEntries(Object.entries(v.items).map(([k,n])=>[map(+k),n]));}if(d.inv&&typeof d.inv==='object'){const i={};for(const [k,n] of Object.entries(d.inv))i[map(+k)]=n;d.inv=i;}d.jpExtra=jpExtra.slice();if(changed){jpRefresh(mcAtlas(atlasCanvas));if(jpActive)jpLoad(jpActive,false).catch(e=>jpSetStatus(e.message));}}
function jpRefresh(tex){const old=atlasTex;atlasTex=tex;for(const mat of Object.values(mats)){if(mat.map===old){mat.map=tex;mat.needsUpdate=true;}}if(typeof handMats!=='undefined')for(const m of Object.values(handMats))if(m.map===old){m.map=tex;m.needsUpdate=true;}if(old&&old!==tex)old.dispose();for(const k in iconCache)delete iconCache[k];for(const k in itemTexCache){itemTexCache[k].dispose();delete itemTexCache[k];}if(renderer){resetMeshPool();for(const r of chunks.values())if(r.built){dropMeshes(r);r.built=false;}lastCCX=1e9;updateHotbarDOM();if(currentPanel==='inv')renderInventory();}}
const jpFaceNames=['east','west','up','down','south','north'];
function jpRef(s,kind){if(typeof s!=='string')return null;let [ns,p]=s.includes(':')?s.split(':',2):['minecraft',s];if(!/^[a-z0-9_.-]+$/.test(ns)||!/^[-a-z0-9_./]+$/.test(p)||p.includes('..'))return null;if(kind==='model'&&!p.startsWith('block/')&&!p.startsWith('item/'))p='block/'+p;return `assets/${ns}/${kind==='model'?'models/':'textures/'}${p}${kind==='model'?'.json':'.png'}`;}
function jpDefaultVariant(bs){if(!bs)return null;let v=bs.variants;if(v){const keys=Object.keys(v).sort((a,b)=>jpRank(b)-jpRank(a)||a.localeCompare(b));let x=v[keys[0]];return Array.isArray(x)?x[0]:x;}let part=bs.multipart?.find(p=>!p.when)||bs.multipart?.[0];let a=part?.apply;return Array.isArray(a)?a[0]:a;}
function jpRank(k){if(k==='')return 100;let n=0;for(const t of k.split(',')){if(/=(north|y|false|bottom|straight|0|lower|single|none)$/.test(t))n+=3;if(/=(true|upper|top|double|east|west|south)$/.test(t))n-=2;}return n;}
let zipLoading;function loadZipLibrary(){if(window.JSZip)return Promise.resolve();return zipLoading||(zipLoading=new Promise((resolve,reject)=>{let t=document.createElement('script');t.src='./jszip.min.js';t.onload=resolve;t.onerror=()=>{zipLoading=null;reject(Error('ZIP library unavailable'));};document.head.append(t);}));}
async function importJarRecipes(z){const paths=Object.keys(z.files).filter(k=>/^data\/minecraft\/recipes?\/[a-z0-9_/]+\.json$/.test(k)).sort().slice(0,5000);let accepted=0;const tags=new Map();async function ingredient(v,depth=0){if(depth>5)return 0;if(Array.isArray(v)){for(const x of v){let id=await ingredient(x,depth+1);if(id)return id;}return 0;}if(v&&typeof v==='object')v=v.item||(v.tag?'#'+v.tag:null);if(typeof v!=='string')return 0;if(v.startsWith('#')){const n=v.slice(1).replace(/^minecraft:/,'');if(!/^[a-z0-9_/]+$/.test(n))return 0;if(tags.has(n))return tags.get(n);const file=z.file('data/minecraft/tags/item/'+n+'.json')||z.file('data/minecraft/tags/items/'+n+'.json');let id=0;try{if(file&&(!file._data?.uncompressedSize||file._data.uncompressedSize<65536)){const a=JSON.parse(await file.async('string'));id=await ingredient((a.values||[]).map(x=>typeof x==='string'?x:x.id),depth+1);}}catch{}tags.set(n,id);return id;}return MC_IDS[v.replace(/^minecraft:/,'')]||0;}for(const path of paths){try{const f=z.file(path);if(!f||f._data?.uncompressedSize>65536)continue;const a=JSON.parse(await f.async('string')),type=String(a.type).replace('minecraft:','');if(!['crafting_shaped','crafting_shapeless'].includes(type))continue;const out=await ingredient(typeof a.result==='string'?a.result:a.result?.id||a.result?.item),qty=a.result?.count||1;if(!out)continue;let p=[];if(type==='crafting_shaped'){if(!Array.isArray(a.pattern)||a.pattern.length>3)continue;for(const row of a.pattern){if(typeof row!=='string'||row.length>3)throw Error();let r=[];for(const ch of row){const id=ch===' '?0:await ingredient(a.key?.[ch]);if(ch!==' '&&!id)throw Error();r.push(id);}p.push(r);}}else{if(!Array.isArray(a.ingredients)||a.ingredients.length<1||a.ingredients.length>9)continue;let flat=[];for(const item of a.ingredients){const id=await ingredient(item);if(!id)throw Error();flat.push(id);}const width=Math.min(flat.length,3);for(let i=0;i<flat.length;i+=width){let r=flat.slice(i,i+width);while(r.length<width)r.push(0);p.push(r);}}if(addRecipe(out,qty,p,type==='crafting_shapeless','jar'))accepted++;}catch{}if(accepted%50===0)await new Promise(r=>setTimeout(r,0));}return accepted;}
async function jpLoad(file,store=true){if(jpBusy)throw Error('A resource pack is already loading.');if(!file||file.size>300*1024*1024)throw Error('Select a JAR or ZIP under 300 MB.');jpBusy=true;$('jpImport').disabled=$('jpReset').disabled=true;let z;try{jpSetStatus('Reading local archive…');await loadZipLibrary();z=await JSZip.loadAsync(file);const keys=Object.keys(z.files),prefix='assets/minecraft/';if(!keys.some(k=>k.startsWith(prefix+'textures/block/')&&k.endsWith('.png')))throw Error('No Java block textures found in this archive.');
const discovered=keys.filter(k=>k.startsWith(prefix+'blockstates/')&&k.endsWith('.json')).map(k=>k.slice((prefix+'blockstates/').length,-5)).filter(n=>/^\w{1,100}$/.test(n)).sort();jpBase();jpAddNames(discovered);jpBase();const itemNames=keys.filter(k=>k.startsWith(prefix+'items/')&&k.endsWith('.json')).map(k=>k.slice((prefix+'items/').length,-5));const legacyItems=keys.filter(k=>k.startsWith(prefix+'models/item/')&&k.endsWith('.json')).map(k=>k.slice((prefix+'models/item/').length,-5));registerExtraItems([...new Set([...itemNames,...legacyItems])].sort());for(const n of extraItems){const id=MC_IDS[n];if(!CREATIVE_INV.includes(id))CREATIVE_INV.push(id);cmdItemNames[n]=id;}try{window.OrbitStorage.setItem(accountScope('voxelcraft.java.items.v1'),JSON.stringify(extraItems))}catch{};
const fresh=mcAtlas(atlasCanvas);fresh.dispose();const nextSlot=32+MC_TILES.length;let cursor=nextSlot;const used=new Map(),jsonCache=new Map(),modelCache=new Map();let matched=0,painted=0,missing=0;
const getJson=async path=>{if(!path||!z.file(path))return null;if(!jsonCache.has(path))jsonCache.set(path,z.file(path).async('string').then(t=>{if(t.length>200000)return null;try{return JSON.parse(t)}catch{return null}}));return jsonCache.get(path);};
async function model(ref,chain=[]){let path=jpRef(ref,'model');if(!path||chain.includes(path)||chain.length>24)return null;if(modelCache.has(path))return modelCache.get(path);const p=(async()=>{const own=await getJson(path);if(!own)return null;const parent=own.parent?await model(own.parent,[...chain,path]):null;return {textures:{...(parent?.textures||{}),...(own.textures||{})},elements:own.elements||parent?.elements||[]};})();modelCache.set(path,p);return p;}
function texRef(m,key){if(!key)return null;let seen=new Set();while(typeof key==='string'&&key.startsWith('#')){if(seen.has(key))return null;seen.add(key);key=m.textures[key.slice(1)];}return jpRef(key,'texture');}
function direct(n){return `assets/minecraft/textures/block/${n}.png`;}
function options(n,face){let root=n.replace(/_slab$|_stairs$|_wall$|_fence$|_fence_gate$|_button$|_pressure_plate$/,'');let plural=[root+'s',root.replace(/_brick$/,'_bricks'),root.replace(/_tile$/,'_tiles'),root+'_planks'];let a=[n+(face==='up'?'_top':face==='down'?'_bottom':face==='north'?'_front':'_side'),n,root,...plural];if(/_log$|_stem$|_pillar$/.test(n)&&['up','down'].includes(face))a.unshift(n+'_top');if(n==='grass_block')a.unshift(face==='up'?'grass_block_top':face==='down'?'dirt':'grass_block_side');if(n==='snow_block')a.unshift('snow');if(n==='water')a.unshift('water_still');if(n==='lava')a.unshift('lava_still');if(n==='oak_leaves')a.unshift('oak_leaves');if(n==='short_grass')a.unshift('short_grass','grass');if(n==='crafting_table')a.unshift(face==='up'?'crafting_table_top':face==='down'?'oak_planks':face==='north'?'crafting_table_front':'crafting_table_side');return [...new Set(a)].map(direct);}
const ctx=atlasCanvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
async function tile(path,tint){if(!path||!z.file(path))return null;let key=path+'|'+(tint||'');if(used.has(key))return used.get(key);if(cursor>=4096)return null;let bitmap;try{const entry=z.file(path);if(entry._data?.uncompressedSize>4*1024*1024)return null;const bytes=await entry.async('uint8array');if(bytes.length>4*1024*1024)return null;bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));if(!bitmap.width||!bitmap.height||bitmap.width>4096||bitmap.height>4096)return null;const t=cursor++,x=(t%64)*16,y=Math.floor(t/64)*16;ctx.clearRect(x,y,16,16);ctx.drawImage(bitmap,0,0,bitmap.width,Math.min(bitmap.height,bitmap.width),x,y,16,16);let im=ctx.getImageData(x,y,16,16),a=im.data,sum=[0,0,0],count=0;for(let i=0;i<a.length;i+=4){if(tint){a[i]=a[i]*tint[0];a[i+1]=a[i+1]*tint[1];a[i+2]=a[i+2]*tint[2];}if(a[i+3]>40){sum[0]+=a[i];sum[1]+=a[i+1];sum[2]+=a[i+2];count++;}}if(tint)ctx.putImageData(im,x,y);if(path.endsWith('/grass_block_side.png')&&z.file(direct('grass_block_side_overlay'))){try{let ov=await createImageBitmap(new Blob([await z.file(direct('grass_block_side_overlay')).async('uint8array')],{type:'image/png'}));let oc=cnv(16,16),ox=oc.getContext('2d');ox.imageSmoothingEnabled=false;ox.drawImage(ov,0,0,ov.width,Math.min(ov.width,ov.height),0,0,16,16);ov.close();let oi=ox.getImageData(0,0,16,16);for(let q=0;q<oi.data.length;q+=4){oi.data[q]*=.56;oi.data[q+1]*=.76;oi.data[q+2]*=.34;}ox.putImageData(oi,0,0);ctx.drawImage(oc,x,y);}catch(e){}}tileAvg[t]=sum.map(v=>count?v/count/255:.5);used.set(key,t);painted++;return t;}catch(e){return null;}finally{bitmap?.close();}}
const entries=Object.entries(MC_IDS).filter(([n,id])=>id&&REG[id]&&!REG[id].item);let done=0;
for(const [n,id] of entries){const R=REG[id];let fallback=Array.from({length:6},(_,i)=>faceTile(R,i));let v=jpDefaultVariant(await getJson(prefix+'blockstates/'+n+'.json')),m=v?.model?await model(v.model):await model('minecraft:block/'+n);let faces=[];for(let i=0;i<6;i++){let face=jpFaceNames[i],path=null,tint=null;if(m){const candidates=m.elements.flatMap(el=>{let f=el.faces?.[face];if(!f)return [];let span=(el.to||[16,16,16]).map((x,j)=>Math.abs(x-(el.from||[0,0,0])[j]));let axis=i<2?0:i<4?1:2;return [{f,area:span.filter((_,j)=>j!==axis).reduce((a,b)=>a*b,1)}];}).sort((a,b)=>b.area-a.area);let f=candidates[0]?.f;path=texRef(m,f?.texture)||texRef(m,m.textures[face]||m.textures[i===2?'top':i===3?'bottom':'side']||m.textures.all||m.textures.particle||m.textures.cross||m.textures.plant);if(f?.tintindex!==undefined)tint=n.includes('water')?[.28,.55,1]:[.53,.74,.32];}if(!path||!z.file(path))path=options(n,face).find(p=>z.file(p));if(path&&(/grass_block_top|(?:^|\/)short_grass\.png|(?:^|\/)grass\.png|_leaves\.png|fern\.png/.test(path)&&!/(cherry|azalea|pale_oak|poplar)/.test(path)))tint=[.56,.76,.34];const t=await tile(path,tint);faces.push(t??fallback[i]);}if(faces.some((t,i)=>t!==fallback[i])){matched++;R.faces=faces;R.tiles=[faces[2],faces[0],faces[3]];}else missing++;if(++done%40===0){jpSetStatus(`Applying textures: ${done}/${entries.length} blocks · ${painted} unique tiles`);await new Promise(r=>setTimeout(r,0));}}
// Read item sprites separately from terrain atlas; original assets stay on the user's device.
for(const k in itemArt)delete itemArt[k];let itemMatched=0;const itemEntries=Object.entries(REG).filter(([id,r])=>r.item&&r.mc&&+id!==0);for(const [id,r] of itemEntries){let path=prefix+'textures/item/'+r.mc+'.png';if(!z.file(path)){const m=await model('minecraft:item/'+r.mc);if(m)path=texRef(m,m.textures.layer0||m.textures.particle)||path;}if(!z.file(path))continue;let bitmap;try{const e=z.file(path);if(e._data?.uncompressedSize>4*1024*1024)continue;const bytes=await e.async('uint8array');if(bytes.length>4*1024*1024)continue;bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));if(bitmap.width>4096||bitmap.height>4096)continue;const c=cnv(16,16),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(bitmap,0,0,bitmap.width,Math.min(bitmap.width,bitmap.height),0,0,16,16);itemArt[id]=c;itemMatched++;}catch{}finally{bitmap?.close();}if(itemMatched%50===0)await new Promise(r=>setTimeout(r,0));}
// Upload the complete atlas with unchanged UVs for existing tiles.
const N=32,W=64*N,c=cnv(W,W),a=c.getContext('2d');a.imageSmoothingEnabled=false;a.drawImage(atlasCanvas,0,0,W,W);for(let t=0;t<cursor;t++){let x=t%64*N,y=Math.floor(t/64)*N;UVT[t]=[(x+.7)/W,1-(y+N-.7)/W,(x+N-.7)/W,1-(y+.7)/W];}const tex=new THREE.CanvasTexture(c);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.anisotropy=1;
const wt=await tile(direct('water_still'),[.30,.56,1]);if(wt!==null){const wc=cnv(16,16);wc.getContext('2d').drawImage(atlasCanvas,wt%64*16,Math.floor(wt/64)*16,16,16,0,0,16,16);const oldWater=waterTex;waterTex=new THREE.CanvasTexture(wc);waterTex.magFilter=waterTex.minFilter=THREE.NearestFilter;waterTex.generateMipmaps=false;waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;if(mats.water){mats.water.map=waterTex;mats.water.needsUpdate=true;}oldWater?.dispose();}
for(const [start,source] of [[5000,19],[5020,MC_IDS.lava]])for(let i=1;i<=7;i++){REG[start+i].tiles=REG[source].tiles.slice();REG[start+i].faces=REG[source].faces?.slice();}for(const r of Object.values(REG)){if(r.baseState&&r.baseState!==LAMP&&r.baseState!==WIRE){r.tiles=REG[r.baseState].tiles.slice();r.faces=REG[r.baseState].faces?.slice();}}jpRefresh(tex);const importedRecipeCount=await importJarRecipes(z);jpActive=file;let persistent='';if(store){try{await jpStorage('put',file);persistent=' · saved on this device';}catch(e){persistent=' · session only (browser storage unavailable)';}}jpSetStatus(`${file.name||'Local pack'} · ${matched}/${entries.length} blocks matched · ${painted} block textures · ${itemMatched} item sprites · ${importedRecipeCount} extra crafting patterns · ${missing} fallback blocks${persistent}`);return {matched,painted,missing,extra:jpExtra.length};
}catch(e){for(const k in itemArt)delete itemArt[k];jpBase();if(atlasCanvas)jpRefresh(mcAtlas(atlasCanvas));throw e;}finally{jpBusy=false;$('jpImport').disabled=$('jpReset').disabled=false;}}
async function jpRestore(){jpBase();try{const f=await Promise.race([jpStorage('get'),new Promise(r=>setTimeout(()=>r(null),2500))]);if(f)await jpLoad(f,false);}catch(e){jpSetStatus('Saved pack unavailable: '+e.message+' · using built-in textures');}}
function jpSync(){for(const [id,k] of [['jpClassic','jpClassic'],['jpFog','jpFog'],['jpIce','jpIce']])$(id).checked=CFG[k]!==false;}
function jpBind(){$('jpImport').onclick=()=>$('jpFile').click();$('jpFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{await jpLoad(f);}catch(err){jpSetStatus('Import failed: '+err.message);}finally{e.target.value='';}};$('jpReset').onclick=async()=>{if(jpBusy)return;try{await jpStorage('delete');jpActive=null;for(let i=GRID_RECIPES.length-1;i>=0;i--)if(GRID_RECIPES[i].source==='jar'){const r=GRID_RECIPES[i],k=recipeKey(r.pattern,r.shapeless);GRID_RECIPES.splice(i,1);recipeMap.delete(k);recipeKeys.delete(k);}for(const k in itemArt)delete itemArt[k];jpBase();jpRefresh(mcAtlas(atlasCanvas));const wc=cnv(16,16);wc.getContext('2d').drawImage(atlasCanvas,29*16,0,16,16,0,0,16,16);const old=waterTex;waterTex=new THREE.CanvasTexture(wc);waterTex.magFilter=waterTex.minFilter=THREE.NearestFilter;waterTex.generateMipmaps=false;waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;if(mats.water){mats.water.map=waterTex;mats.water.needsUpdate=true;}old?.dispose();jpSetStatus('Built-in textures restored.');}catch(e){jpSetStatus('Could not remove saved pack: '+e.message);}};for(const k of ['jpClassic','jpFog','jpIce'])$(k).onchange=()=>{CFG[k]=$(k).checked;persistSettings();if(k==='jpClassic'){if(mats.water){mats.water.needsUpdate=true;}jpSetStatus((jpActive?jpActive.name+' · ':'')+'Visual preset saved. Reload for square/round sun and moon.');}};$('jpGallery').onclick=()=>{try{if(CFG.mode!=='creative'||ST==='title')throw Error('Enter a Creative world first.');if(!confirm('Place a block display near your current position? The Workshop Undo button can remove it.'))return;let x=Math.floor(P.pos.x)+5,z=Math.floor(P.pos.z)+5,y=Math.floor(P.pos.y),cells=[];const names=['grass_block','dirt','stone','cobblestone','oak_log','oak_planks','oak_leaves','glass','sand','sandstone','crafting_table','furnace','chest','tnt','bookshelf','diamond_ore','iron_ore','gold_ore','coal_ore','diamond_block','redstone_block','emerald_block','obsidian','deepslate','calcite','polished_calcite','calcite_pillar','polished_calcite_bricks','packed_ice','packed_ice_bricks','snow_bricks','ice_crystal','brittle_ice','icicle','chiseled_soulshale','oak_stairs','oak_slab','oak_fence','red_wool','blue_concrete','amethyst_block','glowstone','moss_block','copper_block','oxidized_copper','nether_bricks','end_stone','purpur_block'];for(let i=0;i<names.length;i++){let dx=(i%8)*2,dz=Math.floor(i/8)*2,id=MC_IDS[names[i]];if(id){cells.push([x+dx,y-1,z+dz,12],[x+dx,y,z+dz,id]);}}if(cells.some(([a,b,c])=>!insideWorld(a,c)||b<MIN_Y||b>=WH))throw Error('Too close to the world border or build limit.');cmdBatch(cells);jpSetStatus('Gallery built: '+cells.length/2+' samples. Use Workshop Undo to remove.');}catch(e){jpSetStatus(e.message);}};}
function jpIceTick(dt){if(CFG.jpIce===false||invulnerable()||!P.onGround){jpIceTime=0;jpIcePos='';return;}const x=Math.floor(P.pos.x),y=Math.floor(P.pos.y-.08),z=Math.floor(P.pos.z);if(getBlock(x,y,z)!==MC_IDS.brittle_ice){jpIceTime=0;jpIcePos='';return;}let key=[x,y,z].join(',');if(key!==jpIcePos){jpIcePos=key;jpIceTime=0;}jpIceTime+=dt;if(jpIceTime>1.25){setBlock(x,y,z,0);S.break('glass');jpIceTime=0;}}

async function boot(){
 if(booted)return;booted=true;
 try{
  $('loadTxt').textContent='Generating lightweight materials…';

  loadSettings();if(TOUCH)$('controlFoot').textContent='Joystick move · drag to look · MINE / PUT / JUMP';if(matchMedia('(prefers-reduced-motion: reduce)').matches){CFG.bob=false;CFG.showHand=false;}
  makeTextures();
  await jpRestore();
  initThree();initField();
  buildUI();
  syncSettingsUI();
  cloudGroup.visible=false;
  wireEvents();
  setMute(false);
  readSlots();await restoreWorld();drawSlots();
  const save=loadSaveData();
  if(save&&save.v===1)prepareWorld(save.seed,save);
  else{if(worldSlots.some(w=>w.id===slotID)||$('titleSaveStatus').classList.contains('saveError')){await allocateSlot('Recovered new world');}prepareWorld(randomSeed64(),null);}
  document.addEventListener('pointerdown',()=>{aInit();aResume();},{once:false});
  requestAnimationFrame(loop);
 }catch(e){
  showErr('Could not start the 3D world: '+(e&&e.message?e.message:e)+'. Try a browser with WebGL enabled.');
 }
}
if(window.THREE)boot();
})();
}
let nexusWorldBoot=false,nexusWorldLoading=false;window.nexusStartWorld=()=>{if(nexusWorldBoot)return;if(nexusWorldLoading)return;nexusWorldLoading=true;const fail=()=>{nexusWorldLoading=false;document.getElementById('errMsg').textContent='The 3D library could not be downloaded. Connect to the internet, then reload or return to Nexus.';document.getElementById('err').classList.remove('hidden');};const ready=()=>{if(nexusWorldBoot)return;nexusWorldBoot=true;nexusWorldLoading=false;document.getElementById('err').classList.add('hidden');launchTerra();};if(window.THREE){ready();return;}let s=document.createElement('script');s.src='three.min.js';s.onload=ready;s.onerror=()=>{let b=document.createElement('script');b.src='https://unpkg.com/three@0.128.0/build/three.min.js';b.onload=ready;b.onerror=fail;document.head.appendChild(b);};document.head.appendChild(s);setTimeout(()=>{if(!nexusWorldBoot)fail();},20000);};
