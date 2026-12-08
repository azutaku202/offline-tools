'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {config,startup}=require('./public-config.cjs');
test('disabled by default',()=>{assert.equal(startup({}),null)});
test('reject unsafe configuration',()=>{assert.throws(()=>config({OFFLINE_PUBLIC_ENABLED:'1'}));assert.throws(()=>config({OFFLINE_PUBLIC_ENABLED:'1',OFFLINE_PUBLIC_ORIGIN:'https://azutaku202.github.io'}))});
test('bounded registry closes',()=>{const s=startup({OFFLINE_PUBLIC_ENABLED:'1',OFFLINE_PUBLIC_ORIGIN:'https://azutaku202.github.io',OFFLINE_PUBLIC_ISOLATED:'1'});const token=s.registry.issue();s.close();assert.throws(()=>s.registry.submit(token,'abcdefghijk',true))});
