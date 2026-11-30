import 'reflect-metadata';
import { Logger } from '@nestjs/common';

// Keep the test output readable; set NODE_TEST_LOGS=1 to see the nodes' logs.
if (!process.env.NODE_TEST_LOGS) Logger.overrideLogger(false);
