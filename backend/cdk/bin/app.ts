#!/usr/bin/env node
import 'source-map-support/register'
import * as cdk from 'aws-cdk-lib'
import { DesignFlowStack } from '../lib/design-flow-stack'

const app = new cdk.App()
new DesignFlowStack(app, 'DesignFlowStack', {
  env: {
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
    account: process.env.CDK_DEFAULT_ACCOUNT,
  },
})
