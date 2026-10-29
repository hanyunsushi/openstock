import {describe,expect,it} from 'vitest';
import {convertCurrency,displayAmount,parseDisplayCurrency,parseExchangeRates} from '@/lib/currency';
const rates={USD:1,CNY:7,HKD:7.8,JPY:150,EUR:.9};
describe('display currency conversion',()=>{
 it('cross converts original quote units through the shared USD base without changing asset weights',()=>{
  expect(convertCurrency(1400,'CNY','HKD',rates)).toBe(1560);
  expect(convertCurrency(2,'USD','CNY',rates)).toBe(14);
  expect(convertCurrency(-10,'USDT','JPY',rates)).toBe(-1500);
  expect(convertCurrency(0,'EUR','USD',rates)).toBe(0);
  expect(convertCurrency(100,'CNY','CNY',{})).toBe(100);
 });
 it('retains original money when conversion is unavailable, including unsupported crypto settlements',()=>{
  expect(displayAmount(100,'CNY','EUR',{})).toEqual({value:100,currency:'CNY',converted:false,unavailable:true});
  expect(convertCurrency(2,'BTC','USD',rates)).toBeNull();
  expect(convertCurrency(2,'USD','JPY',{JPY:NaN})).toBeNull();
  expect(convertCurrency(2,'CNY','USD',{CNY:0})).toBeNull();
  expect(displayAmount(NaN,'USD','CNY',rates).value).toBeNull();
  expect(displayAmount(null,'USD','CNY',rates).value).toBeNull();
 });
 it('does not relabel native amounts or allow arbitrary settings and ignores invalid provider rates',()=>{
  expect(displayAmount(1400,'CNY','native',rates)).toEqual({value:1400,currency:'CNY',converted:false,unavailable:false});
  expect(parseDisplayCurrency('JPY')).toBe('JPY');expect(parseDisplayCurrency('BTC')).toBe('native');
  expect(parseExchangeRates({base:'USD',date:'2026-10-29',rates:{USD:999,CNY:7,HKD:-1,EUR:'bad',JPY:Infinity}}).rates).toEqual({USD:1,CNY:7});
  expect(()=>parseExchangeRates({base:'EUR',date:'2026-10-29',rates})).toThrow();
 });
});
