const path = require("path");
const webpack = require("webpack");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const NodePolyfillPlugin = require("node-polyfill-webpack-plugin");
const ESLintPlugin = require("eslint-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");

exports.default = {
	mode: "development",
	entry: "./src/index.tsx",
	devtool: "source-map",
	output: {
		filename: "main.js",
		path: path.resolve(__dirname, "dist"),
	},
	resolve: {
		extensions: [".tsx", ".ts", ".js"],
		fallback: { fs: false, module: false },
	},
	module: {
		rules: [
			{
				test: /\.m?js$/,
				exclude: /(node_modules|bower_components)/,
				use: {
					loader: "babel-loader",
					options: {
						presets: ["@babel/preset-env"],
						plugins: ["macros"],
					},
				},
			},
			{
				test: /\.tsx?$/,
				use: {
					loader: "ts-loader",
				},
			},
			{
				test: /\.css$/i,
				use: ["style-loader", "css-loader"],
			},
		],
	},
	plugins: [
		new HtmlWebpackPlugin({
      template: path.resolve(__dirname, "src/index.html"),
      
    }),
    new CopyPlugin({
      patterns: [
        { from: path.resolve(__dirname, "./src/manifest.json"), to: path.resolve(__dirname, "dist/manifest.json") }
      ],
    }),
		new webpack.SourceMapDevToolPlugin(),
		new NodePolyfillPlugin(),
		new ESLintPlugin(),
	],
};
