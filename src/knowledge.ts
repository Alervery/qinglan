import type {Palace,Rule} from './domain';
import rulesData from '../data/rules.json';
export const rules=rulesData as Rule[];
export const stems=[...'甲乙丙丁戊己庚辛壬癸'];
export const branches=[...'子丑寅卯辰巳午未申酉戌亥'];
export const jiazi=Array.from({length:60},(_,i)=>stems[i%10]+branches[i%12]);
export const ring=[1,8,3,4,9,2,7,6];
export const palaceOrder=[4,9,2,3,5,7,8,1,6];
export const palaces:Palace[]=[
 {id:1,name:'坎一',direction:'正北',element:'水',trigram:'☵',mountains:['壬','子','癸'],branches:['子'],star:'天蓬',door:'休门'},
 {id:2,name:'坤二',direction:'西南',element:'土',trigram:'☷',mountains:['未','坤','申'],branches:['未','申'],star:'天芮',door:'死门'},
 {id:3,name:'震三',direction:'正东',element:'木',trigram:'☳',mountains:['甲','卯','乙'],branches:['卯'],star:'天冲',door:'伤门'},
 {id:4,name:'巽四',direction:'东南',element:'木',trigram:'☴',mountains:['辰','巽','巳'],branches:['辰','巳'],star:'天辅',door:'杜门'},
 {id:5,name:'中五',direction:'中宫',element:'土',trigram:'',mountains:[],branches:[],star:'天禽',door:''},
 {id:6,name:'乾六',direction:'西北',element:'金',trigram:'☰',mountains:['戌','乾','亥'],branches:['戌','亥'],star:'天心',door:'开门'},
 {id:7,name:'兑七',direction:'正西',element:'金',trigram:'☱',mountains:['庚','酉','辛'],branches:['酉'],star:'天柱',door:'惊门'},
 {id:8,name:'艮八',direction:'东北',element:'土',trigram:'☶',mountains:['丑','艮','寅'],branches:['丑','寅'],star:'天任',door:'生门'},
 {id:9,name:'离九',direction:'正南',element:'火',trigram:'☲',mountains:['丙','午','丁'],branches:['午'],star:'天英',door:'景门'}];

