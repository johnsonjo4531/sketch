const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

exports.default = {
	mode: 'development',
	entry: './src/index.tsx',
	devtool: 'source-map',
  output: {
    filename: 'main.js',
    path: path.resolve(__dirname, 'dist'),
	},
	resolve: {
    extensions: ['.tsx', ".ts", '.js'],
  },
	module: {
		rules: [
			{
				test: /\.tsx?$/,
				use: {
					loader: 'ts-loader'
				}
			},
			{
        test: /\.css$/i,
        use: ['style-loader', 'css-loader'],
      },
		]
	},
	plugins: [
		new HtmlWebpackPlugin({
			template: path.resolve(__dirname, 'src/index.html'),	
		}),
		new webpack.SourceMapDevToolPlugin(),
	],
};
