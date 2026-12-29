import type {Course} from './course-schema';
import {hasTerminalPractice} from '../practice/terminal-model';
import {lectureWorkshops} from './lecture-workshops';
import {mlsecopsWorkshops} from './mlsecops-workshops';
import {appliedPracticeIndex} from './applied-practice.generated';
export function lessonTaskCount(lesson:Course['lessons'][number]){
 const executable=lesson.sqlPractice?.length??(hasTerminalPractice(lesson.id)?1:Number(Boolean(lesson.exercise))+Number(Boolean(lesson.transfer)));
 return executable+(lectureWorkshops[lesson.id]?.length??mlsecopsWorkshops[lesson.id]?.length??0)+(appliedPracticeIndex[lesson.id]?.count??0);
}
