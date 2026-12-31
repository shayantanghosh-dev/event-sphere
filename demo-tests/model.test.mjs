import test from "node:test";import assert from "node:assert/strict";
import {seed,total,filterVendors,amountValue,textValue,readState} from "../demo/model.mjs";
test("sample budget and task assumptions",()=>{const s=seed();assert.equal(total(s.budget),91000);assert.equal(s.tasks.filter(t=>t.done).length,2);assert.equal(s.event.target-total(s.budget),59000)});
test("vendor filters are case-insensitive and combinable",()=>{assert.equal(filterVendors("kolkata","Venue").length,1);assert.equal(filterVendors("HOWRAH","Photography").length,1);assert.equal(filterVendors("impossible","").length,0)});
test("input limits",()=>{assert.equal(amountValue("500"),500);for(const n of ["",0,-1,"1.5","Infinity",10000001])assert.throws(()=>amountValue(n));assert.equal(textValue("  hello  "),"hello");assert.throws(()=>textValue(""));assert.throws(()=>textValue("long",2))});
test("fresh demo and malformed storage are safe",()=>{const s=seed();s.tasks.push({id:"z"});assert.equal(seed().tasks.length,5);assert.equal(readState({getItem:()=>"{broken"}).tasks.length,5)});
